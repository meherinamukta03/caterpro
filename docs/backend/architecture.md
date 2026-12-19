---
title: Backend Architecture
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Architecture

> **Status: Design Specification — Planned.** The Express application does not exist yet.

## 1. Style

The backend is planned as a **modular monolith**: one deployable Express application, with domain modules that own their HTTP surface and business rules. See [Modules](modules.md).

## 2. Layer diagram

```mermaid
flowchart TD
    Client[HTTP client] --> MW[Middleware pipeline]
    MW --> Router[Module router]
    Router --> Controller[Controller]
    Controller --> Validator[Zod validator]
    Controller --> Service[Domain service]
    Service --> Repo[Repository]
    Repo --> Model[Mongoose model]
    Model --> DB[(MongoDB)]
    Service --> Adapter[Integration adapter]
    Adapter --> Ext[External provider]
    Service --> Event[Domain event]
    Event --> Job[Job handler]
    Controller --> Response[Response formatter]
    MW --> ErrorHandler[Error handler]
```

## 3. Dependency rules

1. Dependencies point inward: route → controller → service → repository → model.
2. Controllers never query the database.
3. Services never read `req` or write `res`.
4. Repositories never make authorization decisions.
5. Models contain schema, indexes, and simple derived helpers only.
6. Integrations expose small domain-oriented interfaces, not raw SDK objects.
7. Modules do not import each other's internals. Cross-domain reads go through an explicit service interface or a read model.

## 4. Request lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant E as Express app
    participant M as Middleware chain
    participant R as Module router
    participant Ctrl as Controller
    participant S as Service
    participant D as MongoDB

    C->>E: HTTP request
    E->>M: requestId, cors, parse body, logger, rate limit
    M->>R: Route match
    R->>M: authenticate, authorize, validate
    M->>Ctrl: Typed request
    Ctrl->>S: Domain operation with DTO
    S->>D: Repository call inside transaction where needed
    D-->>S: Result
    S-->>Ctrl: Domain result or AppError
    Ctrl-->>E: Success envelope or next(error)
    E-->>C: JSON response
```

## 5. Error handling

All expected failures are represented by `AppError` with:

```ts
// Planned shape — api/src/common/errors/AppError.ts
type AppErrorOptions = {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  isOperational: boolean;
};
```

Rules:

- Services throw typed errors; controllers never catch them unless adding context.
- A single error middleware maps `AppError` to the documented error envelope.
- Mongoose validation errors map to `VALIDATION_ERROR` with field details.
- Duplicate key errors map to `CONFLICT` with a safe message.
- Unexpected errors map to `INTERNAL_ERROR`; details are logged with `requestId` but not returned.
- Every error response includes `requestId`.

See [Middleware](middleware.md) and [API overview](../api/api-overview.md).

## 6. Transaction boundaries

| Operation | Boundary |
| --- | --- |
| Create booking | Insert booking + reserve slot check; run in a MongoDB session when multi-document writes are required. |
| Confirm booking | Update booking status + append timeline entry. |
| Create checkout | Insert payment + provider call; idempotency key prevents duplicates. |
| Webhook processing | Verify signature, upsert provider event, update payment, update booking; idempotent by provider event ID. |
| Refund | Update payment refunds + booking payment status. |
| Refresh token rotation | Revoke old token hash + insert new token hash. |

The application never assumes MongoDB multi-document transactions are available in every environment. Where a replica set is unavailable, services must use compensating writes and record reconciliation state. Production deployment is planned with a replica set.

## 7. Cross-module interaction

```mermaid
flowchart LR
    BookingService[Booking service] -->|creates booking| EventBus[Internal event emitter]
    EventBus --> PaymentHandler[Payment handler]
    EventBus --> NotificationHandler[Notification handler]
    EventBus --> AuditHandler[Audit handler]
    PaymentService[Payment service] -->|payment.succeeded| EventBus
    EventBus --> BookingStateHandler[Booking state handler]
```

Planned event names:

| Event | Producer | Consumers |
| --- | --- | --- |
| `booking.created` | Booking | Notification, audit |
| `booking.confirmed` | Booking | Notification, audit |
| `booking.cancelled` | Booking | Payment, notification, audit |
| `payment.initiated` | Payment | Audit |
| `payment.succeeded` | Payment | Booking, notification, audit |
| `payment.failed` | Payment | Notification, audit |
| `payment.refunded` | Payment | Booking, audit |
| `user.role.changed` | User | Audit, session invalidation |

Events are in-process and best-effort in the initial design. Critical effects must be completed synchronously inside the service that owns the state; handlers perform secondary work. A durable queue is a future evolution.

## 8. Configuration and validation

- `config/env.ts` parses and validates all variables at startup using Zod.
- Missing required variables prevent startup with a clear error that names the variable but never prints its value.
- Optional integrations degrade gracefully when unconfigured: AI features disabled, email send skipped with a warning.
- Health readiness reports database connectivity and optional integration status without secrets.

See [Environment variables](../setup/environment-variables.md).

## 9. Shared response contract

Controllers use common helpers so every endpoint returns the same envelope:

```ts
// Planned usage
return sendSuccess(res, {
  message: 'Packages retrieved',
  data: items,
  meta: buildPaginationMeta(page, limit, total),
});
```

## 10. Security controls in the pipeline

| Control | Placement |
| --- | --- |
| TLS | Reverse proxy / platform |
| Helmet security headers | Early middleware |
| CORS allowlist | Early middleware, before routes |
| Body size limit | JSON parser options |
| Request ID | First middleware |
| Rate limit | Before auth on auth/AI/checkout routes |
| Authentication | Route-level for protected endpoints |
| Authorization | After authentication, before validation |
| Validation | After authorization |
| Output encoding | JSON serialization; no HTML rendering in API |

See [Security overview](../security/security-overview.md).

## 11. Scalability and future evolution

| Current design | Future option |
| --- | --- |
| In-process events | Durable queue with retry and dead-letter handling. |
| Local disk uploads in development | Object storage with signed URLs. |
| In-memory rate limiting | Redis-backed distributed limiter. |
| Scheduled handlers in one process | Separate worker deployment. |
| Hand-written response types | Generated types from `api/openapi.yaml`. |

## 12. Related documents

- [Folder structure](folder-structure.md)
- [Modules](modules.md)
- [Services](services.md)
- [Middleware](middleware.md)
- [System architecture](../system-architecture.md)
