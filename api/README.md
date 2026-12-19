# CaterPro API

> **Status: Backend architecture scaffold.** Configuration, module boundaries, middleware, shared types, and model/interface contracts are present. No business logic or API endpoints have been implemented.

This directory contains the planned Express + TypeScript backend for the CaterPro catering service management platform.

## Architecture

- `src/config/`: environment, database, auth, and payment configuration.
- `src/modules/`: domain modules with separate route, controller, service, validation, interface, and model files.
- `src/middleware/`: shared HTTP middleware.
- `src/services/`: cross-module service placeholders.
- `src/utils/`: reusable helpers.
- `src/types/`: shared TypeScript types.
- `src/constants/`: roles, routes, and status constants.
- `src/routes/index.ts`: module route registration.
- `src/app.ts`: Express application assembly.
- `src/server.ts`: HTTP server entry point.

## Module inventory

`auth`, `user`, `manager`, `package`, `category`, `booking`, `payment`, `review`, `analytics`, `ai`.

There is no separate menu module. Menu items are embedded in the package model.

## Scripts

```bash
npm install
cp .env.example .env
npm run dev
npm run build
npm start
```

Do not commit `.env` or any secret value.

## Implementation boundary

Route modules are intentionally empty. Controllers and services define contracts only. No endpoint handlers, provider calls, state transitions, or domain workflows exist yet.
