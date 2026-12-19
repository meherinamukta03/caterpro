---
title: System Architecture
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# System Architecture

> **Status: Design Specification — Planned.** No implementation exists. This document defines the target architecture.

## 1. Architectural style

CaterPro is planned as two applications with a shared domain vocabulary:

- **`web/`** — a Next.js application using the App Router. It renders public pages, authenticated dashboards, and forms.
- **`api/`** — a Node.js/Express **modular monolith**. Each domain (auth, user, package, booking, payment, manager, category, ai) owns its routes, controllers, services, validators, and types.
- **MongoDB** — the single system of record.

The modular monolith is preferred over microservices because consistency of the booking and payment lifecycle is more important than independent deployment at this stage. Modules are separated by code boundaries, not network boundaries. See [Backend architecture](backend/architecture.md).

## 2. Context diagram

```mermaid
flowchart TB
    subgraph Actors
        Guest[Guest visitor]
        Customer[Customer]
        Manager[Catering manager]
        Admin[Administrator]
    end

    subgraph CaterPro
        Web[web - Next.js UI]
        API[api - Express modular monolith]
        DB[(MongoDB)]
    end

    Guest -->|Browse catalog| Web
    Customer -->|Book and pay| Web
    Manager -->|Operate| Web
    Admin -->|Administer| Web

    Web -->|REST JSON over HTTPS| API
    API -->|Mongoose queries and aggregations| DB

    API -->|Signed webhook events| PaymentProvider[Payment provider]
    API -->|Inference requests| AIProvider[AI provider]
    API -->|Notifications| EmailProvider[Email provider]
    PaymentProvider -.->|Webhook callback| API
```

## 3. Container responsibilities

| Container | Responsibility | Must not do |
| --- | --- | --- |
| `web` | Render UI, collect input, call API, hold access token in memory. | Contain business rules, sign JWTs, read MongoDB directly, hold provider secrets. |
| `api` | Enforce auth and RBAC, validate input, own business rules, persist data, integrate providers. | Render HTML, store UI state, expose database credentials to clients. |
| `mongodb` | Persist domain documents and indexes. | Enforce cross-document business transitions without application services. |
| Payment provider | Collect payment details, emit signed events. | Be trusted on unverified client callbacks. |
| AI provider | Generate text given controlled context. | Receive secrets or unrestricted user records. |

## 4. Request flow

### 4.1 Authenticated read

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js web
    participant A as Express api
    participant D as MongoDB

    B->>W: Navigate to /dashboard/bookings
    W->>W: Refresh access token if missing or expired
    W->>A: GET /api/v1/bookings with Bearer token
    A->>A: authenticate, authorize, validate query
    A->>D: BookingRepository.listByOwner
    D-->>A: Documents
    A-->>W: 200 success envelope with data and meta
    W-->>B: Rendered booking list
```

### 4.2 Authenticated mutation

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js web
    participant A as Express api
    participant D as MongoDB
    participant P as Payment provider

    B->>W: Submit booking + payment
    W->>A: POST /api/v1/bookings
    A->>A: authenticate, validate Zod schema, authorize CUSTOMER
    A->>D: Insert booking as PENDING
    A->>A: POST /api/v1/payments/checkout
    A->>P: Create checkout session with idempotency key
    P-->>A: Checkout URL and provider reference
    A->>D: Persist payment as INITIATED
    A-->>W: 201 booking + checkout URL
    W-->>B: Redirect to provider checkout
    P-->>A: Signed webhook event
    A->>A: Verify signature, upsert event, transition payment
    A->>D: Update payment and booking state
    A-->>P: 2xx acknowledgement
```

## 5. Frontend–backend communication

| Concern | Design |
| --- | --- |
| Protocol | HTTPS REST, JSON bodies. |
| Base URL | `NEXT_PUBLIC_API_BASE_URL` in the browser; `API_BASE_URL` in server code. |
| API version | Path prefix `/api/v1`. |
| Auth header | `Authorization: Bearer <accessToken>` for protected routes. |
| Refresh token | httpOnly, Secure, `SameSite=None` cookie scoped to the API origin; rotated on use. |
| CORS | Explicit allowlist from `CORS_ORIGIN`, credentials enabled, no wildcard with credentials. |
| Success format | `{ success: true, message, data, meta }`. |
| Error format | `{ success: false, error: { code, message, details? }, requestId }`. |
| Pagination | `page` (1-based) and `limit` (default 20, max 100); returned in `meta`. |
| Idempotency | Mutating payment and booking creation endpoints accept `Idempotency-Key`. |
| Caching | TanStack Query; public catalog cached longer than authenticated data. |
| File upload | `multipart/form-data` for package images only; JSON everywhere else. |

Full contract: [API overview](api/api-overview.md). Client details: [Frontend API integration](frontend/api-integration.md).

## 6. Backend internal layering

```mermaid
flowchart TD
    R[Route] --> C[Controller]
    C --> V[Zod validator]
    C --> S[Service]
    S --> Rep[Repository / Model]
    S --> I[Integration adapters]
    S --> E[Domain events]
    E --> J[Jobs and notification handlers]
    C --> Resp[Response formatter]
```

Rules:

1. Routes only declare paths and middleware chains.
2. Controllers translate HTTP to service calls; no database queries in controllers.
3. Services own business rules and transaction boundaries.
4. Repositories/models own persistence details.
5. Integrations isolate third-party SDKs behind a local interface.
6. Modules communicate through service interfaces or domain events, never through each other's models.

See [Modules](backend/modules.md) and [Services](backend/services.md).

## 7. Cross-cutting concerns

| Concern | Planned approach |
| --- | --- |
| Authentication | Access + refresh JWT; see [Backend authentication](backend/authentication.md). |
| Authorization | Central permission map enforced by `authorize` middleware; see [Authorization](backend/authorization.md). |
| Validation | Zod schemas shared conceptually between web and api; parse at boundaries. |
| Error handling | Typed `AppError`; single error middleware; stable error codes. |
| Logging | Structured JSON with `requestId`, `userId`, `method`, `path`, `status`, `durationMs`. |
| Rate limiting | Per-IP and per-user limits on auth, AI, and checkout routes. |
| Audit | Staff mutations written to `audit_logs`. |
| Health | `GET /health` and `GET /health/ready` planned for orchestration. |
| Time | Store UTC; format for display on the client. |

## 8. Security boundaries

```mermaid
flowchart LR
    Client[Untrusted client] -->|HTTPS| Edge[TLS + CORS + rate limit]
    Edge --> Auth[JWT verification]
    Auth --> RBAC[Permission check]
    RBAC --> Validation[Zod validation]
    Validation --> Service[Service layer]
    Service --> DB[(MongoDB)]
    Service --> Ext[Provider adapters]
```

Never trust client-supplied role, price, payment status, or booking status. These are recomputed server-side. See [Security overview](security/security-overview.md).

## 9. Deployment topology (planned)

```mermaid
flowchart TB
    CDN[Static asset CDN] --> WebNodes[Next.js instances]
    LB[Load balancer / reverse proxy] --> APINodes[Express API instances]
    WebNodes --> LB
    APINodes --> Mongo[(MongoDB replica set)]
    APINodes --> Redis[(Redis - optional rate limit / job queue)]
    APINodes --> Providers[Payment, AI, email providers]
```

- `web` and `api` are built and deployed independently.
- API nodes are stateless; sessions live in MongoDB and the signed token.
- Redis is optional in development and planned for production rate limiting and scheduled jobs.
- Exact hosting provider and domain are **Unknown / Unavailable**.

See [Deployment](setup/deployment.md).

## 10. Architectural decisions

| ID | Decision | Alternatives considered | Rationale | Status |
| --- | --- | --- | --- | --- |
| ADR-01 | Modular monolith API | Microservices, serverless functions | Fewer deployment boundaries; simpler transactional booking/payment consistency. | Planned |
| ADR-02 | MongoDB with Mongoose | PostgreSQL + Prisma | Catalog flexibility and aggregation pipelines for reporting. | Planned |
| ADR-03 | Next.js App Router | Vite SPA | Public catalog SEO and server-side data fetching. | Planned |
| ADR-04 | JWT access token in memory + refresh cookie | Both tokens in localStorage | Reduces XSS token exposure. | Planned |
| ADR-05 | Provider-agnostic payment adapter | Direct provider SDK calls in services | Allows provider change without business rule changes. | Planned |
| ADR-06 | Idempotency keys for mutations | No deduplication | Protects against duplicate bookings and charges on retry. | Planned |
| ADR-07 | Shared Zod schemas conceptually, duplicated per app | Published shared npm package | Simpler initial setup; a shared package can be introduced later. | Planned |

## 11. Trade-offs and known risks

| Risk | Mitigation |
| --- | --- |
| Contract drift between `web` and `api` | OpenAPI contract in `api/openapi.yaml` and generated types planned. |
| Duplicate state between payment provider and database | Signed webhooks are authoritative; reconciliation job planned. |
| AI provider cost and latency | Strict timeouts, rate limits, short context windows, response caching. |
| RBAC mistakes | Single permission matrix in [Role permissions](security/role-permissions.md) used by tests. |
| Unvalidated assignment scope | Confirm against official brief before coding. |

## 12. Related documents

- [Project overview](project-overview.md)
- [Backend architecture](backend/architecture.md)
- [Frontend API integration](frontend/api-integration.md)
- [API overview](api/api-overview.md)
- [Security overview](security/security-overview.md)
