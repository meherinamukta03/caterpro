---
title: Environment Variables
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Environment Variables

> **Status: Design Specification — Planned.** These are the canonical planned variable names. **No secret values appear in this document or anywhere in `docs/`.**

## 1. Rules

1. Only names, purpose, and requirement level are documented.
2. `.env`, `.env.local`, and `.env.*.local` are gitignored.
3. `.env.example` files contain names with empty or placeholder-free values only.
4. Variables marked **Secret** must never be exposed to browser code or committed.
5. Only variables prefixed `NEXT_PUBLIC_` may be read by browser code.
6. Startup validation reports the *name* of a missing variable, never its value.

## 2. API variables (`api/.env`)

| Variable | Required | Secret | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | No | Runtime mode (`development`, `production`, `test`). |
| `PORT` | No | No | HTTP listener port. |
| `API_BASE_URL` | Yes | No | Public API origin, used for redirect/callback construction. |
| `APP_URL` | Yes | No | Frontend origin allowlisted for redirects. |
| `MONGODB_URI` | Yes | **Yes** | MongoDB connection string. |
| `MONGODB_DB_NAME` | Yes | No | Database name. |
| `JWT_ACCESS_SECRET` | Yes | **Yes** | Access token signing key. |
| `JWT_REFRESH_SECRET` | Yes | **Yes** | Refresh token derivation/signing key. |
| `JWT_ACCESS_TTL` | No | No | Access token lifetime; see [Backend authentication](../backend/authentication.md). |
| `JWT_REFRESH_TTL` | No | No | Refresh token lifetime. |
| `JWT_ISSUER` | Yes | No | Expected `iss` claim. |
| `JWT_AUDIENCE` | Yes | No | Expected `aud` claim. |
| `JWT_ALGORITHM` | No | No | Configured signing algorithm from an allowlist. |
| `BCRYPT_ROUNDS` | No | No | Password hashing cost. |
| `CORS_ORIGIN` | Yes | No | Comma-separated allowed frontend origins. |
| `DEFAULT_CURRENCY` | No | No | ISO 4217 default currency. |
| `LOG_LEVEL` | No | No | Structured logging verbosity. |
| `PAYMENT_PROVIDER` | No | No | Selected payment adapter identifier. |
| `PAYMENT_API_KEY` | No | **Yes** | Provider server-side API key. |
| `PAYMENT_WEBHOOK_SECRET` | No | **Yes** | Webhook signature secret. |
| `AI_PROVIDER` | No | No | Selected AI adapter identifier. |
| `AI_API_KEY` | No | **Yes** | AI provider key. |
| `AI_MODEL` | No | No | Model identifier used by the adapter. |
| `AI_TIMEOUT_MS` | No | No | AI request timeout. |
| `EMAIL_PROVIDER` | No | No | Selected email adapter identifier. |
| `EMAIL_API_KEY` | No | **Yes** | Email provider key. |
| `RATE_LIMIT_MAX` | No | No | Request ceiling per window. |
| `RATE_LIMIT_WINDOW_MS` | No | No | Rate-limit window length. |
| `REDIS_URL` | No | **Yes** | Optional shared store for rate limiting/jobs. |
| `UPLOAD_DIR` | No | No | Local package image storage path in development. |
| `MAX_UPLOAD_MB` | No | No | Maximum accepted image size. |
| `COOKIE_SECURE` | No | No | Whether refresh cookies require HTTPS outside production. |

## 3. Web variables (`web/.env.local`)

| Variable | Required | Secret | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | No | Browser-visible API origin including `/api/v1`. |
| `API_BASE_URL` | No | No | Server-side API origin for public data fetches. |
| `NEXT_PUBLIC_APP_URL` | No | No | Canonical app origin for metadata/canonical URLs. |
| `NEXT_PUBLIC_DEFAULT_CURRENCY` | No | No | Display currency hint; must match API currency. |
| `NEXT_PUBLIC_AI_ENABLED` | No | No | Feature flag for showing the assistant UI. |

The web application must never receive `MONGODB_URI`, JWT secrets, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET`, `AI_API_KEY`, or `EMAIL_API_KEY`.

## 4. Environment-specific expectations

| Environment | Required integrations |
| --- | --- |
| Local development | MongoDB; payment/AI/email may be unconfigured with graceful degradation. |
| Staging | MongoDB, payment provider, AI provider, email provider recommended. |
| Production | MongoDB replica set, payment provider, AI provider, email provider, shared rate-limit store recommended. |

## 5. Validation rules (planned)

- `MONGODB_URI` must parse as a MongoDB connection string.
- `JWT_ISSUER` and `JWT_AUDIENCE` must be non-empty.
- `CORS_ORIGIN` entries must be absolute HTTP(S) origins; wildcard with credentials is rejected.
- Currency values must be three uppercase letters.
- Numeric variables must be positive integers where applicable.
- `NEXT_PUBLIC_AI_ENABLED` is a boolean flag.

## 6. Secret handling

1. Generate secrets with a cryptographically secure source.
2. Use different secrets per environment.
3. Rotate secrets on exposure; rotation of JWT secrets invalidates existing tokens.
4. Store production secrets in the hosting platform's secret manager, not in files.
5. Never print secrets in logs, tests, CI output, or documentation.

## 7. Related documents

- [Installation](installation.md)
- [Deployment](deployment.md)
- [Backend authentication](../backend/authentication.md)
- [Security overview](../security/security-overview.md)
