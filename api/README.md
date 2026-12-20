# Feastify API

> **Status: Step 1 foundation.** Express + TypeScript application setup, validated environment configuration, health check, and graceful server lifecycle are in place. Authentication, database integration, and business modules are intentionally deferred.

## Current scope

- Node.js 20+ with Express and TypeScript in ESM mode.
- Zod-validated environment configuration in `src/config/env.ts`.
- Centralized middleware and route registration in `src/app.ts`.
- Basic `GET /health` endpoint.
- Graceful startup and shutdown handling in `src/server.ts`.
- No MongoDB connection.
- No authentication implementation.
- No business module endpoints.

## Architecture

- `src/config/`: environment, auth, and payment configuration.
- `src/modules/`: domain module contracts only.
- `src/middleware/`: shared HTTP middleware.
- `src/services/`: cross-module service placeholders.
- `src/utils/`: reusable helpers.
- `src/types/`: shared TypeScript types.
- `src/constants/`: roles, routes, and status constants.
- `src/routes/index.ts`: planned module route registration.
- `src/routes/health.route.ts`: health check route.
- `src/app.ts`: Express application assembly.
- `src/server.ts`: HTTP server entry point.

## Scripts

```bash
npm install
cp .env.example .env
npm run dev
npm run typecheck
npm run build
npm start
```

Fill in `.env` with local values before running the server. Never commit secrets.

## Next step

Step 2 will add MongoDB connection and database integration. Do not implement authentication or business workflows as part of Step 1.
