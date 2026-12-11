use dotenvy::dotenv;
use once_cell::sync::OnceCell;
use serde::Deserialize;
use std::env;
use std::sync::atomic::{AtomicUsize, Ordering};
use surrealdb::engine::remote::ws::{Client, Ws, Wss};
use surrealdb::opt::auth::Root;
use surrealdb::types::{RecordId, SurrealValue};
use surrealdb::Surreal;

/// Pool of independent WebSocket connections to SurrealDB.
///
/// A single `Surreal<Client>` multiplexes every query over one socket, and
/// queries issued concurrently over it queue up behind each other (each one
/// costs a full round trip to the remote instance to drain). The frontend
/// fires requests in parallel (employees + policies, both counts), so
/// requests are spread round-robin over this pool instead.
static DB_POOL: OnceCell<Vec<Surreal<Client>>> = OnceCell::new();
static DB_COUNTER: AtomicUsize = AtomicUsize::new(0);

async fn connect(db_url_is_tls: bool, addr: &str, user: &str, pass: &str, ns: &str, name: &str) -> anyhow::Result<Surreal<Client>> {
    let db = if db_url_is_tls {
        Surreal::new::<Wss>(addr).await
    } else {
        Surreal::new::<Ws>(addr).await
    }
    .map_err(|e| anyhow::anyhow!("Failed to connect to database at {addr}: {e}"))?;

    db.signin(Root {
        username: user.to_string(),
        password: pass.to_string(),
    })
    .await
    .map_err(|e| anyhow::anyhow!("Failed to sign in to database: {e}"))?;

    db.use_ns(ns)
        .use_db(name)
        .await
        .map_err(|e| anyhow::anyhow!("Failed to use namespace '{ns}' / database '{name}': {e}"))?;

    Ok(db)
}

#[derive(Debug, Deserialize, SurrealValue)]
struct EmployeeNumberRow {
    id: RecordId,
    employee_id: Option<i32>,
}

/// Older employee rows were created before the integer `employee_id` field
/// existed. Give them stable numbers in email order so policies can reference
/// them.
async fn backfill_employee_numbers(db: &Surreal<Client>) -> anyhow::Result<()> {
    let mut response = db
        .query("SELECT id, employee_id FROM employees ORDER BY email ASC;")
        .await?;
    let rows: Vec<EmployeeNumberRow> = response.take(0)?;

    let mut next = rows
        .iter()
        .filter_map(|row| row.employee_id)
        .max()
        .unwrap_or(0)
        + 1;

    for row in rows {
        if row.employee_id.is_some() {
            continue;
        }
        db.query("UPDATE $id SET employee_id = $employee_id;")
            .bind(("id", row.id))
            .bind(("employee_id", next))
            .await?;
        next += 1;
    }

    Ok(())
}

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

    let db = connect(use_tls, addr, &db_user, &db_pass, &db_ns, &db_name).await?;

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

    // The integer id shown in the UI and referenced by policies.employee_id.
    if let Err(e) = db
        .query("DEFINE INDEX IF NOT EXISTS unique_employee_number ON employees FIELDS employee_id UNIQUE;")
        .await
    {
        eprintln!("Warning: could not create unique index on employees.employee_id: {e}");
    }

    if let Err(e) = backfill_employee_numbers(&db).await {
        eprintln!("Warning: could not backfill employee numbers: {e}");
    }

    // Additional pooled connections (see DB_POOL). Failing to open one is
    // not fatal: the pool just stays smaller.
    // Default 2 matches this frontend's max request fan-out (employees +
    // policies, or both counts); larger pools measurably slowed the remote
    // SurrealDB Cloud instance down instead of speeding queries up.
    let pool_size: usize = env::var("DB_POOL_SIZE")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(2)
        .clamp(1, 32);
    let mut pool = vec![db];
    for i in 1..pool_size {
        match connect(use_tls, addr, &db_user, &db_pass, &db_ns, &db_name).await {
            Ok(extra) => pool.push(extra),
            Err(e) => {
                eprintln!("Warning: could not open pooled DB connection {i}: {e}");
                break;
            }
        }
    }
    println!("Database pool ready ({} connection(s))", pool.len());

    DB_POOL
        .set(pool)
        .map_err(|_| anyhow::anyhow!("Database already initialized"))?;

    Ok(())
}

pub fn get_db() -> &'static Surreal<Client> {
    let pool = DB_POOL.get().expect("Database not initialized");
    let i = DB_COUNTER.fetch_add(1, Ordering::Relaxed);
    &pool[i % pool.len()]
}

/// Ping the database. Returns false instead of panicking when the database
/// is unavailable, so the health endpoint can report 503.
pub async fn db_healthy() -> bool {
    match DB_POOL.get() {
        Some(pool) => match pool.first() {
            Some(db) => db.query("RETURN 1").await.is_ok(),
            None => false,
        },
        None => false,
    }
}
