---
title: Backend Middleware
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Middleware

> **Status: Design Specification — Planned.** No middleware exists yet.

## 1. Global pipeline order

```mermaid
flowchart TD
    A[requestId] --> B[helmet]
    B --> C[CORS]
    C --> D[Body parser with size limit]
    D --> E[Structured request logger]
    E --> F[Global rate limiter]
    F --> G[Module router]
    G --> H{Protected route?}
    H -->|Yes| I[authenticate]
    H -->|No| K[validate]
    I --> J[authorize]
    J --> K
    K --> L[Controller]
    L --> M[notFound on unmatched path]
    M --> N[errorHandler]
```

Application-level middleware is registered in `app.ts`; route-level middleware is declared in each `<module>.routes.ts`.

## 2. Middleware inventory

| File | Scope | Responsibility |
| --- | --- | --- |
| `request-id.ts` | Global | Generate or forward `X-Request-Id`; attach to `req.requestId` and response header. |
| `request-logger.ts` | Global | Log method, path, status, duration, `requestId`, and user id when available. |
| `validate.ts` | Route | Parse params/query/body with a Zod schema; store results in `req.validated`. |
| `authenticate.ts` | Route | Verify access token and attach `req.user`. |
| `authorize.ts` | Route | Check required permissions and optional ownership policy. |
| `rate-limit.ts` | Route/global | Limit requests by IP and user; set `Retry-After`. |
| `not-found.ts` | Global tail | Return standardized 404 envelope for unmatched paths. |
| `error-handler.ts` | Global tail | Convert errors to the standard error envelope. |
| `async-handler.ts` | Utility wrapper | Forward rejected async controller promises to `next`. |

See [Backend authentication](authentication.md) and [Authorization](authorization.md).

## 3. Request ID

- Accept a valid incoming `X-Request-Id` (bounded length, safe characters) or generate a UUID.
- Include it in every log line and in both success and error responses.
- Use it as the support correlation key.

## 4. CORS

| Setting | Planned value |
| --- | --- |
| Origin | Explicit allowlist from `CORS_ORIGIN` (comma-separated origins). |
| Credentials | `true` |
| Methods | `GET, POST, PATCH, DELETE, OPTIONS` |
| Headers | `Content-Type, Authorization, X-Request-Id, Idempotency-Key` |
| Wildcard with credentials | Prohibited |

Preflight requests must be handled before authentication.

## 5. Body parsing

- `express.json({ limit: '<configured>' })` with a conservative default.
- `express.urlencoded({ extended: false })` only if a form flow requires it.
- Webhook routes require the **raw body** for signature verification; register a raw parser for that path before the JSON parser, or expose the raw buffer on `req`.
- Malformed JSON returns `400 VALIDATION_ERROR`.

## 6. Validation middleware

```ts
// Planned usage — api/src/modules/booking/booking.routes.ts
router.post(
  '/',
  authenticate,
  authorize('bookings.create'),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);
```

Rules:

- Validate `params`, `query`, and `body` separately.
- Unknown query keys are rejected rather than silently ignored.
- ObjectId strings are validated before reaching services.
- Validation failures return `400 VALIDATION_ERROR` with `error.details` keyed by field path.

## 7. Authentication middleware

- Reads `Authorization: Bearer <token>`.
- Missing or malformed header → `401 UNAUTHENTICATED`.
- Verifies signature, algorithm, issuer, audience, expiry, and required claims.
- Checks that the session is not revoked where applicable.
- Attaches `{ id, role, sessionId }` to `req.user`.
- Never accepts a role from a request body or header.

See [JWT verification](../security/jwt-verification.md).

## 8. Authorization middleware

```ts
// Planned signature
authorize(permission: Permission, options?: { ownership?: 'self-or-staff' });
```

- Runs after `authenticate`.
- Returns `403 INSUFFICIENT_PERMISSION` on failure.
- Ownership checks that depend on resource id are repeated in the service after loading the resource.

## 9. Rate limiting

| Route group | Planned limit basis |
| --- | --- |
| `/auth/login`, `/auth/register` | Per IP + normalized email |
| `/auth/refresh` | Per session |
| `/auth/forgot-password` | Per IP and per email |
| `/ai/*` | Per user, with a lower ceiling |
| `/payments/checkout` | Per user |
| Global | Per IP |

Responses use `429 RATE_LIMITED` with `Retry-After`. Production uses a shared store; development may use in-process state.

## 10. Error handler

```ts
// Planned shape — api/src/common/middleware/error-handler.ts
function errorHandler(err, req, res, next) {
  // 1. Detect AppError.
  // 2. Map Mongoose validation errors to VALIDATION_ERROR.
  // 3. Map duplicate keys to CONFLICT.
  // 4. Map everything else to INTERNAL_ERROR.
  // 5. Log with requestId; return standardized envelope.
}
```

Never return stack traces, SQL/Mongo error text, provider secrets, or token contents.

## 11. Health middleware

Health routes bypass authentication, rate limiting, and body parsing where possible. Readiness checks use short timeouts and return only booleans and status labels.

## 12. Testing expectations

Planned middleware tests:

- missing/invalid token rejected;
- expired token rejected with `TOKEN_EXPIRED`;
- insufficient permission rejected with `403`;
- invalid query rejected with field details;
- unknown path returns 404 envelope;
- unexpected error returns 500 with `requestId` and no stack trace;
- webhook raw body preserved;
- CORS rejects unlisted origins.

## 13. Related documents

- [Backend authentication](authentication.md)
- [Authorization](authorization.md)
- [API overview](../api/api-overview.md)
- [Security overview](../security/security-overview.md)
