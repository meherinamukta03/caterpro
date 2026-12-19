---
title: Deployment
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Deployment

> **Status: Design Specification — Planned.** No deployment configuration exists yet. Hosting provider, domain, and pipeline tooling are **Unknown / Unavailable**.

## 1. Deployment units

| Unit | Type | State |
| --- | --- | --- |
| `web` | Next.js application | Stateless; build once, deploy to multiple instances. |
| `api` | Express application | Stateless; deploy to multiple instances. |
| MongoDB | Database | Stateful; replica set planned for production. |
| Redis | Optional shared store | Stateful; planned for rate limiting and jobs. |
| Object storage | Package images | Stateful; planned for production. |

## 2. Topology

```mermaid
flowchart TB
    Internet[Internet] --> LB[Load balancer / reverse proxy]
    LB --> Web1[web instance A]
    LB --> Web2[web instance B]
    LB --> API1[api instance A]
    LB --> API2[api instance B]
    API1 --> Mongo[(MongoDB replica set)]
    API2 --> Mongo
    API1 --> Redis[(Redis optional)]
    API2 --> Redis
    API1 --> Ext[Payment / AI / email providers]
    API2 --> Ext
```

Routing plan: platform-specific; the host may route `/api/*` to the API service and all other paths to the web service. Exact domain and path rules are **Unknown / Unavailable**.

## 3. Build steps (planned)

### API

```bash
cd api
npm ci
npm run lint
npm test
npm run build
npm start
```

### Web

```bash
cd web
npm ci
npm run lint
npm test
npm run build
npm start
```

Build-time vs runtime variables must be distinguished: only `NEXT_PUBLIC_*` values are inlined into the browser bundle. Secrets are injected at runtime.

## 4. Release sequence

1. Run tests and builds in CI (planned).
2. Apply index changes explicitly to MongoDB.
3. Deploy API instances.
4. Verify `/health` and `/health/ready`.
5. Deploy web instances.
6. Run smoke checks against the production origin.
7. Monitor error rate and authentication failures.

## 5. Health checks

| Check | Used for | Expected |
| --- | --- | --- |
| `GET /health` | Liveness | Process is up. |
| `GET /health/ready` | Readiness | MongoDB reachable; optional integrations reported without secrets. |

Orchestrators should not route traffic to an instance whose readiness check fails.

## 6. Secret injection

- Production secrets come from the platform secret manager.
- Names are listed in [Environment variables](environment-variables.md).
- No secret values are stored in the repository or documentation.
- Rotate JWT secrets during a maintenance window because rotation invalidates sessions.

## 7. CORS and cookies in production

1. `CORS_ORIGIN` must list exact frontend origins.
2. Credentials are enabled; wildcard origins are prohibited.
3. Refresh cookies require `Secure` and `SameSite=None` when web and API are on different sites.
4. Confirm third-party cookie policies if the two origins are not same-site; a BFF proxy is the planned fallback.

## 8. Data operations

| Task | Approach |
| --- | --- |
| Index creation | Explicit migration/deployment step; do not rely on `autoIndex` in production. |
| Backups | MongoDB replica set with scheduled snapshots; schedule is Unknown / Unavailable. |
| Restore | Platform-specific; must be tested before launch. |
| Image storage | Upload directory in development; object storage in production. |
| Log retention | Unknown / Unavailable; must be agreed before launch. |

## 9. Rollback (planned)

1. Redeploy the previous application image.
2. Keep MongoDB schema changes backward compatible.
3. Do not roll back destructive data changes; use a forward fix.
4. Re-run smoke checks after rollback.

## 10. Operational checklist

- [ ] HTTPS terminated and enforced.
- [ ] Security headers present.
- [ ] Health and readiness checks wired to orchestrator.
- [ ] Secrets injected from platform store.
- [ ] CORS allowlist correct.
- [ ] MongoDB indexes created.
- [ ] Payment webhook endpoint registered with provider.
- [ ] Email sender/domain verified.
- [ ] Structured logs and audit logs retained per policy.
- [ ] Monitoring and alerting configured (tooling Unknown / Unavailable).

## 11. Related documents

- [Installation](installation.md)
- [Environment variables](environment-variables.md)
- [System architecture](../system-architecture.md)
- [Security overview](../security/security-overview.md)
