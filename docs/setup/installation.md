---
title: Installation and Local Development
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Installation and Local Development

> **Status: Design Specification — Planned.** The `web/` and `api/` applications do not exist yet. Commands below are the intended setup sequence for future implementation.

## 1. Prerequisites (planned)

| Tool | Version / requirement |
| --- | --- |
| Node.js | 20 LTS or newer |
| npm | Bundled with Node.js |
| MongoDB | 7.x or MongoDB Atlas-compatible service |
| Git | Current stable version |
| TypeScript | Installed per project via dev dependencies |
| Optional: Redis | For shared rate limiting and job queues outside local development |

No global CLI beyond Node/npm is required.

## 2. Expected repository state

```text
caterpro/
├── docs/       # exists now
├── web/        # planned, not present
├── api/        # planned, not present
└── README.md   # planned, not present
```

Do not run the commands below until `web/` and `api/` have been created. See [Project structure](../project-structure.md).

## 3. Planned setup sequence

### 3.1 Install API dependencies

```bash
cd api
npm install
cp .env.example .env
# Fill in local values in .env; never commit it.
npm run dev
```

Planned scripts in `api/package.json`:

| Script | Purpose |
| --- | --- |
| `dev` | Start the API in watch mode. |
| `build` | Compile TypeScript. |
| `start` | Run the compiled server. |
| `lint` | Run ESLint. |
| `test` | Run Vitest suites. |

### 3.2 Install web dependencies

```bash
cd web
npm install
cp .env.example .env.local
# Fill in local values in .env.local; never commit it.
npm run dev
```

Planned scripts in `web/package.json`:

| Script | Purpose |
| --- | --- |
| `dev` | Start the Next.js development server. |
| `build` | Production build. |
| `start` | Serve the production build. |
| `lint` | Run ESLint. |
| `test` | Run Vitest suites. |

Exact ports are configuration decisions; the API and web dev servers must use different ports.

## 4. Environment files

Only variable **names** are documented. See [Environment variables](environment-variables.md).

- `api/.env.example` → copied to `api/.env`.
- `web/.env.example` → copied to `web/.env.local`.
- `.env`, `.env.local`, and `.env.*.local` must be gitignored.

## 5. Database preparation (planned)

1. Start MongoDB or configure a reachable cluster.
2. Set `MONGODB_URI` and `MONGODB_DB_NAME`.
3. Start the API; Mongoose creates collections and indexes on first use when `autoIndex` is enabled for development.
4. Production index creation should be an explicit deployment step rather than relying on `autoIndex`.

No seed script is planned. Initial manager/admin provisioning is **Unknown / Unavailable**.

## 6. Local verification checklist

- [ ] `GET /health` returns a success envelope.
- [ ] `GET /health/ready` reports MongoDB connectivity.
- [ ] `POST /api/v1/auth/register` creates a `CUSTOMER`.
- [ ] `POST /api/v1/auth/login` returns an access token and sets a refresh cookie.
- [ ] `GET /api/v1/auth/me` succeeds with the token.
- [ ] `GET /api/v1/categories` and `GET /api/v1/packages` return paginated results.
- [ ] Web app loads `/` and `/packages` without authentication.
- [ ] Direct navigation to `/dashboard` redirects to `/login` when unauthenticated.
- [ ] Manager routes return 403 for a customer token.

## 7. Development workflow (planned)

1. Create a feature branch from `develop`.
2. Update the API contract (`api/openapi.yaml`) when endpoints change.
3. Implement backend module changes with tests.
4. Implement frontend integration with matching types.
5. Update the relevant documents in `docs/`.
6. Run lint, build, and tests in both projects.
7. Open a pull request.

See [Git workflow](../development/git-workflow.md) and [Testing](../development/testing.md).

## 8. Common setup problems

| Symptom | Planned diagnosis |
| --- | --- |
| API fails at startup naming an env variable | Missing required variable in `api/.env`; see [Environment variables](environment-variables.md). |
| Mongo connection timeout | Wrong `MONGODB_URI`, network rules, or database not running. |
| Browser blocked by CORS | `CORS_ORIGIN` does not include the web origin. |
| Refresh cookie not sent | Cross-site cookie attributes or CORS credentials misconfigured. |
| `401` after login | Token audience/issuer mismatch or clock skew. |
| AI endpoints return 503 | AI provider variables not configured. |
| Web build fails on env access | Missing `NEXT_PUBLIC_*` variable or invalid `env.ts` parsing. |

See [Troubleshooting](../development/troubleshooting.md).

## 9. Related documents

- [Environment variables](environment-variables.md)
- [Deployment](deployment.md)
- [Project structure](../project-structure.md)
- [Testing](../development/testing.md)
