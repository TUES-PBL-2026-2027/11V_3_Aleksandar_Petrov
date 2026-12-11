# Tribuna

Tribuna is a football ticketing project for Bulgarian stadiums. The planned stack is React and Three.js for the seat viewer, Spring Boot for the API, and PostgreSQL for storage.

## Backend

```mermaid
flowchart LR
    API[HTTP controllers] --> Services[Business logic]
    Services --> Repositories[Spring Data JPA]
    Repositories --> PostgreSQL
    Services --> Events[WebSocket seat updates]
```

Flyway creates the PostgreSQL schema. A conditional database update holds a seat atomically, and checkout creates an order and tickets.

- **Factory** (`JsonStadiumFactory`) validates an uploaded layout and builds the stadium, sectors and seats together.
- **Strategy** (`PricingStrategy`) gives standard seats and VIP blocks separate pricing rules.
- **Observer** (`SeatStatusObserver`) broadcasts seat changes after the transaction commits.

## Tests

Use JDK 21. The backend tests use H2 by default and cover validation, booking races, and ticket check-in.

```sh
cd backend
./mvnw test
```

On Windows, run `.\mvnw.cmd test` from `backend/`.
