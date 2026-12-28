# Tribuna Frontend

The web client of Tribuna: a 3D seat viewer for real Bulgarian football stadiums, built with React,
TypeScript and Three.js (React Three Fiber). The home page is a MapLibre satellite map where you pick
a city and a stadium, then open its 3D model and pick your exact seats.

## Commands

Run them inside `frontend/`:

| Command         | What it does                                   |
| --------------- | ---------------------------------------------- |
| `npm ci`        | Install the exact dependencies from the lock   |
| `npm run dev`   | Start the Vite dev server                      |
| `npm test`      | Run the Vitest tests once                      |
| `npm run lint`  | Run ESLint                                     |
| `npm run build` | Type-check and write the production build      |
| `npm run catalog` | Copy changed seat rows of the 3D models into the backend catalog |

## Full stack

For the Docker and Kubernetes setup with the backend and database, see the [root README](../README.md).
