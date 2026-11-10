# syntax=docker/dockerfile:1

# ---------- Stage 1: build the frontend ----------
FROM node:24-alpine AS frontend
WORKDIR /build/frontend

# Enable the pinned pnpm toolchain declared in package.json's packageManager field.
RUN corepack enable

# Install dependencies first to maximize layer caching.
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Copy the source and build the static bundle (tsc + vite).
COPY frontend/ ./
RUN pnpm build

# ---------- Stage 2: build the backend ----------
FROM rust:1-bookworm AS backend
WORKDIR /build/backend

# surrealdb-core is a large crate; this layer is intentionally early so it
# stays cached as long as the manifests don't change.
COPY backend/Cargo.toml backend/Cargo.lock ./
COPY backend/src ./src
RUN cargo build --release --locked

# ---------- Stage 3: runtime ----------
FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 app

WORKDIR /app

COPY --from=backend /build/backend/target/release/employee /app/employee
COPY --from=frontend /build/frontend/dist /app/static

ENV STATIC_DIR=/app/static \
    PORT=3100

USER app
EXPOSE 3100

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD curl --fail --silent http://127.0.0.1:${PORT}/health || exit 1

CMD ["/app/employee"]
