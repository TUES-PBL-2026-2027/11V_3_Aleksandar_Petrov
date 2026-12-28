# Tribuna

Tribuna is a football ticketing platform where fans pick their exact seats inside 3D models of real Bulgarian stadiums. Selected seats are held atomically in PostgreSQL to prevent double booking, live seat updates broadcast over WebSocket, and completed orders issue unique QR ticket codes for gate check-in.

## Architecture

```mermaid
flowchart LR
    UI["React + Three.js\n3D Stadium Viewer"]
    WEB["nginx\nSite + /api and /ws proxy"]
    API["Spring Boot API\nController -> Service -> Repository"]
    WS["Live Updates\nWebSocket (STOMP)"]
    DB[("PostgreSQL 17\n11 Tables via Flyway")]

    UI -->|"HTTP"| WEB
    UI <-->|"Seat Events"| WEB
    WEB -->|"/api"| API
    WEB <-->|"/ws"| WS
    API --> DB
    API --> WS
```

The backend is split into three one-way layers: **controllers** handle HTTP requests and input validation, **services** hold booking and pricing rules, and **repositories** (Spring Data JPA) handle PostgreSQL access.

Database migrations run automatically through Flyway in [`backend/src/main/resources/db/migration`](backend/src/main/resources/db/migration) across 11 tables. Seat holds use a single conditional `UPDATE` so concurrent requests cannot claim the same seat, and `tickets.match_seat_id` has a `UNIQUE` constraint to prevent duplicate tickets.

### Data

```mermaid
erDiagram
    clubs ||--o{ stadiums : owns
    clubs ||--o{ matches : "home, away"
    clubs |o--o{ users : organizes
    stadiums ||--o{ sectors : has
    stadiums ||--o{ matches : hosts
    sectors ||--o{ blocks : has
    blocks ||--o{ seats : has
    matches ||--o{ price_zones : "price per sector"
    sectors ||--o{ price_zones : has
    matches ||--o{ match_seats : "free, held or sold"
    seats ||--o{ match_seats : has
    users ||--o{ orders : places
    matches ||--o{ orders : for
    orders ||--o{ tickets : has
    match_seats ||--o| tickets : "sold as"
```

Clubs, stadiums, seats and prices start in [`backend/src/main/resources/catalog`](backend/src/main/resources/catalog), which the backend loads into an empty database. The site asks `/api/clubs`, `/api/stadiums` and `/api/matches/current?stadium=...`, lays the answer over the 3D model and then follows seat changes over WebSocket. Only the shapes and colours of the stadiums live in the frontend.

## Design Patterns

- **Factory (`StadiumFactory`)**
  - **Problem:** Uploading a stadium from JSON requires rejecting duplicate sector or block codes and oversized stadiums before any seat is created.
  - **Why it fits:** `JsonStadiumFactory` checks and builds the full stadium aggregate in one place instead of spreading parsing logic across services.
  - **Files:** `backend/src/main/java/bg/tues/tribuna/stadium/` (`StadiumFactory.java`, `JsonStadiumFactory.java`).

- **Strategy (`PricingStrategy`)**
  - **Problem:** Ticket prices differ between standard seating and VIP blocks.
  - **Why it fits:** Each pricing rule lives in its own class and `PricingStrategyResolver` takes the first one that supports the seat, keeping `MatchService` free of price-tier branching.
  - **Files:** `backend/src/main/java/bg/tues/tribuna/match/pricing/` (`PricingStrategy.java`, `StandardPricingStrategy.java`, `VipBlockPricingStrategy.java`, `PricingStrategyResolver.java`).

- **Observer (`SeatStatusObserver`)**
  - **Problem:** Holds, purchases, releases, and expirations must broadcast live updates to everyone viewing the same match.
  - **Why it fits:** `BookingService` publishes a `SeatStatusEvent`, `SeatStatusPublisher` passes it on after the transaction commits and `WebSocketSeatStatusObserver` pushes it to the clients subscribed to that match, keeping booking logic independent from WebSocket delivery.
  - **Files:** `backend/src/main/java/bg/tues/tribuna/booking/` (`SeatStatusObserver.java`, `SeatStatusPublisher.java`, `WebSocketSeatStatusObserver.java`).

## Run & Test

Prerequisites: JDK 21, Node 22, Docker and, for Kubernetes, [kind](https://kind.sigs.k8s.io/) with kubectl. All commands run from the repository root.

### Tests

```bash
# Backend: unit, integration and 20-thread seat-hold concurrency tests (in-memory H2, no database needed)
(cd backend && sh mvnw test)        # Windows PowerShell: cd backend; .\mvnw.cmd test; cd ..

# Frontend
(cd frontend && npm ci && npm test)
```

### Docker Compose

Create an environment file outside the repository (for example `../tribuna.env`):

```env
POSTGRES_PASSWORD=replace-with-strong-password
JWT_SECRET=replace-with-32-char-random-secret
```

Optionally set `TRIBUNA_ADMIN_EMAIL` and `TRIBUNA_ADMIN_PASSWORD` (in this file, or in the `backend-secret` Kubernetes secret) to create the first admin on startup.

Start the stack:

```bash
docker compose --env-file ../tribuna.env up --build -d
```

Open `http://127.0.0.1:8081` for the frontend and `http://127.0.0.1:8082/actuator/health` for the backend (set `BACKEND_PORT` in the environment file to use another port). The API is also reachable through the site, for example `http://127.0.0.1:8081/api/clubs`.

### Kubernetes (Kind)

```bash
kind create cluster --name tribuna --config k8s/kind.yaml
docker build -t tribuna-frontend:local ./frontend
docker build -t tribuna-backend:local ./backend
kind load docker-image tribuna-frontend:local tribuna-backend:local --name tribuna

kubectl --context kind-tribuna create namespace tribuna
kubectl --context kind-tribuna -n tribuna create secret generic postgres --from-literal=POSTGRES_PASSWORD="replace-with-strong-password"
kubectl --context kind-tribuna -n tribuna create secret generic backend-secret --from-literal=JWT_SECRET="replace-with-32-char-random-secret"
kubectl --context kind-tribuna apply -k k8s
```

Open `http://127.0.0.1:18080`. The API is reachable through the site at `/api`, for example `http://127.0.0.1:18080/api/clubs`.

PostgreSQL data survives pod deletion: the StatefulSet's `PersistentVolumeClaim` (`pgdata-postgres-0`) is bound to a `PersistentVolume` that Kind's default storage class (`standard`, local-path provisioner) provisions dynamically.

### CI/CD

A push to `main` runs the tests, publishes both images to GHCR tagged with the commit SHA and rolls them out to the `tribuna` cluster. A deployment that fails to roll out is returned to its previous revision. The namespace and secrets above must exist before the first deploy.

One-time runner setup:

1. In the repository settings, require approval for workflows from outside contributors, then add a self-hosted Windows runner with the label `tribuna`.
2. The account the runner uses needs Docker, kubectl and the `kind-tribuna` context in its kubeconfig (`kind export kubeconfig --name tribuna`).
3. If `kind` is not on its `PATH`, set the `KIND_EXE` environment variable to the full path of `kind.exe` and restart the runner.
