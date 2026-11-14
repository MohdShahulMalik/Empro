use dotenvy::dotenv;
use once_cell::sync::OnceCell;
use std::env;
use surrealdb::engine::remote::ws::{Client, Ws, Wss};
use surrealdb::opt::auth::Root;
use surrealdb::Surreal;

static DB: OnceCell<Surreal<Client>> = OnceCell::new();

pub async fn init_db() -> anyhow::Result<()> {
    dotenv().ok();

    let db_url = env::var("SURREAL_URL").map_err(|_| anyhow::anyhow!("SURREAL_URL must be set"))?;
    let db_user = env::var("SURREAL_USER").map_err(|_| anyhow::anyhow!("SURREAL_USER must be set"))?;
    let db_pass = env::var("SURREAL_PASS").map_err(|_| anyhow::anyhow!("SURREAL_PASS must be set"))?;
    let db_name = env::var("SURREAL_DB").map_err(|_| anyhow::anyhow!("SURREAL_DB must be set"))?;
    let db_ns = env::var("SURREAL_NS").map_err(|_| anyhow::anyhow!("SURREAL_NS must be set"))?;

    // Accept either a bare host[:port] (defaults to plain ws://) or a full
    // ws://, wss:// (e.g. SurrealDB Cloud), http:// or https:// URL. The
    // client itself joins the /rpc path.
    let (use_tls, addr) = if let Some(rest) = db_url.strip_prefix("wss://") {
        (true, rest)
    } else if let Some(rest) = db_url.strip_prefix("https://") {
        (true, rest)
    } else if let Some(rest) = db_url.strip_prefix("ws://") {
        (false, rest)
    } else if let Some(rest) = db_url.strip_prefix("http://") {
        (false, rest)
    } else {
        (false, db_url.as_str())
    };
    // The client joins /rpc itself; drop a trailing slash or explicit path.
    let addr = addr.trim_end_matches('/');
    let addr = addr.strip_suffix("/rpc").unwrap_or(addr);

    println!(
        "Connecting to: {}://{addr}",
        if use_tls { "wss" } else { "ws" }
    );

    let db = if use_tls {
        Surreal::new::<Wss>(addr).await
    } else {
        Surreal::new::<Ws>(addr).await
    }
    .map_err(|e| anyhow::anyhow!("Failed to connect to database at {addr}: {e}"))?;

    db.signin(Root {
        username: db_user,
        password: db_pass,
    })
    .await
    .map_err(|e| anyhow::anyhow!("Failed to sign in to database: {e}"))?;

    db.use_ns(&db_ns)
        .use_db(&db_name)
        .await
        .map_err(|e| anyhow::anyhow!("Failed to use namespace '{db_ns}' / database '{db_name}': {e}"))?;

    // SurrealDB refuses to read from a table that doesn't exist yet, which
    // would make every read on a fresh deployment fail. The app is schemaless,
    // so make sure the two tables exist up front (idempotent).
    db.query("DEFINE TABLE IF NOT EXISTS employees SCHEMALESS; DEFINE TABLE IF NOT EXISTS policies SCHEMALESS;")
        .await
        .map_err(|e| anyhow::anyhow!("Failed to define database schema: {e}"))?;

    // Enforce email uniqueness at the database level. If existing rows
    // contain duplicates the index build fails; log and continue rather
    // than refusing to boot, but surface it loudly.
    if let Err(e) = db
        .query("DEFINE INDEX IF NOT EXISTS unique_employee_email ON employees FIELDS email UNIQUE;")
        .await
    {
        eprintln!("Warning: could not create unique index on employees.email (duplicate rows?): {e}");
    }

    DB.set(db)
        .map_err(|_| anyhow::anyhow!("Database already initialized"))?;

    Ok(())
}

pub fn get_db() -> &'static Surreal<Client> {
    DB.get().expect("Database not initialized")
}

/// Ping the database. Returns false instead of panicking when the database
/// is unavailable, so the health endpoint can report 503.
pub async fn db_healthy() -> bool {
    match DB.get() {
        Some(db) => db.query("RETURN 1").await.is_ok(),
        None => false,
    }
}
