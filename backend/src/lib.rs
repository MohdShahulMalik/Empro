pub mod cache;
pub mod handlers;
pub mod models;
pub mod database;
pub mod error;

use std::net::TcpListener;
use std::path::PathBuf;
use actix_web::{dev::Server, http::Method, web, App, HttpRequest, HttpResponse, HttpServer};
use actix_web::middleware::{Compress, Logger};
use actix_cors::Cors;
use actix_files::{Files, NamedFile};

use crate::error::AppError;
use crate::handlers::{emp_handlers::*, policy_handlers::*};

/// Liveness *and* readiness probe: reports 503 unless the database answers.
async fn health() -> HttpResponse {
    if crate::database::initialize::db_healthy().await {
        HttpResponse::Ok().body("OK")
    } else {
        HttpResponse::ServiceUnavailable().body("database unreachable")
    }
}

async fn favicon(data: web::Data<PathBuf>) -> Result<NamedFile, AppError> {
    NamedFile::open_async(data.join("favicon.ico"))
        .await
        .map_err(|_| AppError::NotExists)
}

async fn logo(data: web::Data<PathBuf>) -> Result<NamedFile, AppError> {
    NamedFile::open_async(data.join("logo.png"))
        .await
        .map_err(|_| AppError::NotExists)
}

/// Serve the built single-page application for any unmatched GET request,
/// so client-side routes like /employees survive a page refresh.
async fn spa_fallback(req: HttpRequest, data: web::Data<PathBuf>) -> Result<NamedFile, AppError> {
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return Err(AppError::NotExists);
    }
    NamedFile::open_async(data.join("index.html"))
        .await
        .map_err(|_| AppError::NotExists)
}

/// Build the CORS middleware.
///
/// * `CORS_ALLOWED_ORIGINS` unset  → deny all cross-origin requests.
///   Same-origin traffic (frontend served by this backend) needs no CORS
///   headers, so this is the safe production default.
/// * `CORS_ALLOWED_ORIGINS=*`      → allow any origin (local development only).
/// * `CORS_ALLOWED_ORIGINS=a,b`    → allow the listed origins.
fn build_cors(allowed: Option<String>) -> Cors {
    match allowed.as_deref().map(str::trim) {
        None | Some("") => Cors::default(),
        Some("*") => Cors::default()
            .allow_any_origin()
            .allow_any_method()
            .allow_any_header()
            .max_age(3600),
        Some(list) => {
            let mut cors = Cors::default()
                .allowed_methods(vec!["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
                .allow_any_header()
                .max_age(3600);
            for origin in list.split(',').map(str::trim).filter(|s| !s.is_empty()) {
                cors = cors.allowed_origin(origin);
            }
            cors
        }
    }
}

pub fn run(listener: TcpListener) -> Result<Server, std::io::Error> {
    // Directory containing the built frontend (index.html, assets/, ...).
    // Defaults to ./static; set STATIC_DIR=/app/static in the Docker image.
    let static_dir = std::env::var("STATIC_DIR").unwrap_or_else(|_| "static".to_string());
    let static_path = PathBuf::from(&static_dir);
    if !static_path.join("index.html").is_file() {
        eprintln!("Warning: {static_dir}/index.html not found; serving API only");
    }

    let cors_allowed = std::env::var("CORS_ALLOWED_ORIGINS").ok();
    match cors_allowed.as_deref().map(str::trim) {
        None | Some("") => {
            eprintln!("CORS_ALLOWED_ORIGINS not set; cross-origin requests will be denied (same-origin still works)")
        }
        Some("*") => {
            eprintln!("Warning: CORS_ALLOWED_ORIGINS=* allows any origin; do not use this in production")
        }
        Some(_) => {}
    }

    let server = HttpServer::new(move || {
        let cors = build_cors(cors_allowed.clone());

        App::new()
            .wrap(Logger::new("%a %r -> %s (%b bytes, %D ms)"))
            .wrap(Compress::default())
            .wrap(cors)
            .app_data(web::Data::new(static_path.clone()))
            .service(web::resource("/health").route(web::get().to(health)))
            .service(
                web::scope("/api")
                    .service(
                        web::scope("/employees")
                            .route("", web::get().to(get_emp))
                            .route("", web::post().to(add_emp))
                            .route("/count", web::get().to(get_emp_no))
                            .route("/{id}", web::put().to(update_emp))
                            .route("/{id}", web::delete().to(delete_emp))
                    )
                    .service(
                        web::scope("/policies")
                            .route("", web::get().to(get_policy))
                            .route("", web::post().to(add_policy))
                            .route("/count", web::get().to(get_policy_no))
                            .route("/{id}", web::patch().to(update_policy))
                            .route("/{id}", web::delete().to(delete_policy))
                    )
            )
            // Built frontend assets emitted by Vite (dist/assets/*).
            .service(Files::new("/assets", static_path.join("assets")).prefer_utf8(true))
            // Public files copied from frontend/public.
            .route("/favicon.ico", web::get().to(favicon))
            .route("/logo.png", web::get().to(logo))
            // Anything else that is not an API call gets the SPA.
            .default_service(web::route().to(spa_fallback))
    })
    .listen(listener)?
    .run();

    Ok(server)
}
