# Finora

Finora is a personal finance and expense tracker. It has a React client and an Express + MongoDB server.

## Features

- Users, login and JWT auth with ownership checks on every record.
- Income and expense transactions, categories, budgets, saving goals, shared expenses, notifications and recurring transactions.
- Bank accounts, bank transactions, transfers between accounts, credit cards and card payments.
- Bank statement CSV upload, row import with duplicate blocking, and reconciliation against app transactions.
- Reports (summary, categories, monthly) and CSV/PDF export.
- Hourly recurring transaction scheduler with a startup catch-up run.
- Request logging, API and auth rate limiting, CORS allow-list, security headers.
- Docker, Docker Compose, Kubernetes manifest and GitHub Actions CI.
- Unit tests (`node --test`) and a live API check script.

## Requirements

- Node.js 20 or newer
- MongoDB (local or a connection string)

## Setup

1. Server

   ```bash
   cd server
   npm install
   ```

   Copy `server/.env.example` to `server/.env` and set values. At minimum set `MONGO_URL` and `JWT_SECRET`.

2. Client

   ```bash
   cd client
   npm install
   ```

   Copy `client/.env.example` to `client/.env` and set `VITE_API_URL` (default `http://localhost:5000/api`).

## Run locally

Server:

```bash
cd server
PORT=5000 node server.js
```

Client:

```bash
cd client
npx vite --host 127.0.0.1 --port 5175
```

Open `http://127.0.0.1:5175`. The API root at `http://127.0.0.1:5000/` returns a health reply.

Set `ENABLE_SCHEDULER=false` to turn off the recurring transaction worker. Rate limits can be tuned with `RATE_LIMIT_MAX` and `AUTH_RATE_LIMIT_MAX`.

## Tests

```bash
cd server
npm test
```

Unit tests cover money rounding, the reconciliation engine and the statement CSV parser.

Live API check (server must be running on port 5000, MongoDB must be reachable):

```bash
cd server
node tests/live_check.js
```

The script creates two test users, runs 35 checks, then removes its own data from the database.

## Build

```bash
cd client
npm run build
```

## Docker

```bash
docker compose up --build
```

Set `JWT_SECRET`, `CLIENT_URL` and other values in an `.env` file for Compose if needed.

## API overview

All routes are under `/api`. Main groups:

- `/api/auth`
- `/api/transactions`, `/api/categories`, `/api/budget`, `/api/report`
- `/api/notifications`, `/api/recurring-transactions`, `/api/shared-expenses`, `/api/saving-goals`
- `/api/bank-accounts`, `/api/bank-transactions`, `/api/transfers`, `/api/credit-cards`
- `/api/bank-statements`
- `/api/reconciliation`

See `docs/API_MATRIX.md` for details.

## Project layout

- `server/` Express API, models, controllers, routes, utilities, tests
- `client/` React + Vite app
- `deploy/` Kubernetes manifest
- `.github/workflows/ci.yml` CI pipeline
- `docker-compose.yml` local stack
