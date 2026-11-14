# Empro — Employee & Policy Management System

A full-stack application designed to streamline the management of company employees and insurance policies. This system features a high-performance Rust backend powered by SurrealDB and a modern, responsive React frontend.

**Note:** This project was developed during my internship at **Veersa Technology**, a tech startup specializing in AI/ML, Big Data, and digital engineering solutions. This application served as a comprehensive exercise in building scalable, full-stack solutions using modern web technologies.

---

## ✨ Features

### Dashboard & Analytics
*   **Overview:** Real-time summary of total employees and policies.
*   **Data Visualization:** Quick insights into system status.

### Employee Management
*   **CRUD Operations:** Create, Read, Update, and Delete employee records.
*   **Search & Filter:** Instantly search employees by name or filter by role.
*   **Detailed Views:** View comprehensive employee profiles.

### Policy Management
*   **CRUD Operations:** Manage insurance policies with full lifecycle support.
*   **Status Tracking:** Filter policies by active/inactive status.
*   **Search:** Quick lookup for specific policy details.

### Technical Highlights
*   **High Performance:** Backend built with Rust for optimal speed and safety.
*   **Modern Database:** Utilizes SurrealDB for flexible data modeling and real-time capabilities.
*   **State Management:** Frontend uses Redux Toolkit for efficient global state handling.
*   **Modern Styling:** Styled with Tailwind CSS v4 for efficient styling.
*   **Theming:** Supports light and dark modes with modern color palettes.
*   **Single-service deployment:** The Rust backend serves the built frontend, so the whole app is one container.

---

## 🛠️ Tech Stack

### Frontend
*   **Framework:** [React](https://react.dev/) with [TypeScript](https://www.typescriptlang.org/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **State Management:** [Redux Toolkit](https://redux-toolkit.js.org/)
*   **Routing:** [React Router](https://reactrouter.com/)
*   **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
*   **HTTP Client:** [Axios](https://axios-http.com/)

### Backend
*   **Language:** [Rust](https://www.rust-lang.org/)
*   **Web Framework:** [Actix-web](https://actix.rs/)
*   **Database:** [SurrealDB](https://surrealdb.com/)
*   **Serialization:** [Serde](https://serde.rs/)

---

## 📂 Project Structure

```
/
├── backend/            # Rust + Actix-web API server
│   ├── src/
│   │   ├── database/   # Database connection and initialization
│   │   ├── handlers/   # API route handlers (Employees, Policies)
│   │   ├── models/     # Data structs (Serde + SurrealDB types)
│   │   └── main.rs     # Entry point
│   ├── docker-compose.yml  # Local SurrealDB instance
│   └── .env.example    # Backend environment template
│
├── frontend/           # React + Vite application
│   ├── src/
│   │   ├── components/ # Reusable UI components
│   │   ├── pages/      # Route views (Dashboard, Employees, etc.)
│   │   ├── store/      # Redux slices and store configuration
│   │   ├── services/   # API integration (Axios)
│   │   └── styles/     # Global styles and Tailwind config
│   └── .env.example    # Frontend environment template
│
├── Dockerfile          # All-in-one production image (frontend build → backend build → runtime)
├── render.yaml         # Render Blueprint (web service, SurrealDB Cloud)
└── .dockerignore
```

---

## 🚀 Getting Started (local development)

### Prerequisites
*   **Node.js** (v20+ recommended) & **pnpm**
*   **Rust** (latest stable) & **Cargo**
*   **Docker** (for the local SurrealDB instance) or a local SurrealDB install

### Backend Setup
1.  Start SurrealDB:
    ```bash
    cd backend
    docker compose up -d
    ```
2.  Create your `.env` from the template and adjust as needed:
    ```bash
    cp .env.example .env
    ```
3.  Run the server:
    ```bash
    cargo run
    ```
    The API will be available at `http://localhost:3100/api` (health check at `/health`).

### Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    pnpm install
    ```
3.  Start the development server:
    ```bash
    pnpm dev
    ```
    Access the UI at `http://localhost:5173`. The dev server proxies `/api` to `http://localhost:3100` (override with `VITE_PROXY_TARGET`).

The API is namespaced under `/api`, e.g. `GET /api/employees`, `GET /api/policies/count`. The frontend calls the same origin by default; set `VITE_API_URL` if you host the frontend separately from the backend.

---

## 🐳 Running with Docker

Build the all-in-one image (builds the frontend, compiles the backend, and
packages both into a slim runtime):

```bash
docker build -t empro .
```

The image does **not** bundle SurrealDB — the app connects to an external instance. Point it at SurrealDB Cloud (production) or any reachable SurrealDB:

```bash
docker run -d --name empro -p 3100:3100 \
  -e SURREAL_URL=wss://your-instance.surrealdb.cloud \
  -e SURREAL_USER=<cloud root user> \
  -e SURREAL_PASS=<cloud root password> \
  -e SURREAL_NS=<namespace> \
  -e SURREAL_DB=<database> \
  empro
```

Or, for a fully local run, start a throwaway SurrealDB container first and use a bare `host:port` URL (`ws://` is the default):

```bash
docker network create empro-net

docker run -d --name empro-surrealdb --network empro-net \
  surrealdb/surrealdb:v3.3.5 \
  start --user root --pass root memory

docker run -d --name empro --network empro-net -p 3100:3100 \
  -e SURREAL_URL=empro-surrealdb:8000 \
  -e SURREAL_USER=root \
  -e SURREAL_PASS=root \
  -e SURREAL_NS=empro \
  -e SURREAL_DB=empro \
  empro
```

Open `http://localhost:3100` — the backend serves both the UI and `/api`.

---

## ☁️ Deploying to Render

This repo ships a [Render Blueprint](https://render.com/docs/blueprint-spec) (`render.yaml`) that deploys the app as a single public web service built from the root `Dockerfile` — React frontend and Rust API in one container, with the frontend calling the API same-origin under `/api`. The blueprint health check hits `/health`. As of now `/health` is a liveness **and** readiness probe: it returns `200 OK` only when the app can query SurrealDB, otherwise `503` — so a deploy whose database is misconfigured will fail its health check instead of serving a broken app.

The app expects an external **SurrealDB**, provided by **SurrealDB Cloud** (managed, recommended) — see below.

### Steps
1.  Create a SurrealDB Cloud instance at [cloud.surrealdb.com](https://cloud.surrealdb.com/) and note its connection details (endpoint, root credentials, namespace, database).
2.  Push this repository to GitHub/GitLab.
3.  In the [Render dashboard](https://dashboard.render.com/), choose **New → Blueprint** and select the repository.
4.  When prompted, enter the `SURREAL_*` values from SurrealDB Cloud:
    *   `SURREAL_URL` — the Cloud endpoint, e.g. `wss://your-instance.surrealdb.cloud` (`wss://` required; TLS is handled by the app)
    *   `SURREAL_USER` / `SURREAL_PASS` — the Cloud root credentials
    *   `SURREAL_NS` / `SURREAL_DB` — your Cloud namespace and database
5.  Deploy. The app becomes available at `https://empro.onrender.com`.

**Notes & caveats**
*   Render sets `PORT` automatically for web services; the backend and its `HEALTHCHECK` read it.
*   CORS is unnecessary for this same-origin setup (cross-origin requests are denied by default). If you split the frontend onto another origin, set `CORS_ALLOWED_ORIGINS=https://your-frontend-host` on the web service and `VITE_API_URL=https://your-backend-host/api` on the frontend build. `CORS_ALLOWED_ORIGINS=*` re-enables allow-any-origin and is meant for local development only.
*   **Prefer self-hosting SurrealDB?** `render.yaml` contains the commented-out blueprint for a private `surrealdb/surrealdb:v3.3.5` service with a persistent disk (requires a paid plan). Switch the web service's `SURREAL_URL` to `empro-surrealdb:8000` and set matching credentials.
*   Seed demo data (optional): `API_BASE=https://empro.onrender.com/api ./populate_db.sh`

---

## 🌱 Seeding demo data (Render)

The repo includes two seeding scripts — they run **from your machine** against the deployed API (nothing needs to be baked into the image or run on Render):

| Script | What it does |
| --- | --- |
| `populate_db.sh` | Bulk demo data: `EMPLOYEE_COUNT` employees (default `100`) with 2 policies each via `POST /api/employees` and `/api/policies` |
| `debug_policy.sh` | Quick sanity check: creates 1 employee and 1 policy and prints the raw responses |

### Steps
1.  Deploy the app (blueprint or Docker) and note its URL, e.g. `https://empro.onrender.com`.
2.  Make sure the instance is awake (free tier sleeps after ~15 min idle — the first request can take a minute):
    ```bash
    curl https://empro.onrender.com/health
    ```
3.  Seed:
    ```bash
    API_BASE=https://empro.onrender.com/api EMPLOYEE_COUNT=50 ./populate_db.sh
    ```
    (`API_BASE` defaults to `http://127.0.0.1:3100/api`, matching a local backend; both scripts honor it.)
4.  Sanity check anytime with:
    ```bash
    API_BASE=https://empro.onrender.com/api ./debug_policy.sh
    ```

**Caveats**
*   The scripts create duplicates — they don't deduplicate. Run once per environment you want demo data in, and never against a database holding real data.
*   Seeding goes through the public API, so it populates the same SurrealDB Cloud database the app reads/writes.
*   Emails are generated as `{first}.{last}{index}@test.com` so re-seeding produces unique addresses.
*   Automating on every deploy? Run the script as a post-deploy step from CI or a one-off job, not inside the image.

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
