use std::env;
use std::net::TcpListener;
use employee::run;
use employee::database::initialize::init_db;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    init_db().await?;

    let host = env::var("HOST").unwrap_or_else(|_| "0.0.0.0".to_string());
    let port: u16 = env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(3100);
    let addr = format!("{host}:{port}");

    println!("Starting the server on {addr}");
    let listener = TcpListener::bind(&addr)?;
    run(listener)?.await?;

    Ok(())
}
