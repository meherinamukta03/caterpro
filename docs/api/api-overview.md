---
title: API Overview and Conventions
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# API Overview and Conventions

> **Status: Design Specification — Planned.** No API exists yet. These contracts define the intended behavior.

## 1. Base URL and versioning

| Item | Value |
| --- | --- |
| Base path | `/api/v1` |
| Health paths | `/health`, `/health/ready` (unversioned, public) |
| Protocol | HTTPS in all non-local environments |
| Content type | `application/json; charset=utf-8` |
| Encoding | UTF-8 |
| Dates | ISO 8601 UTC strings, e.g. `2026-12-19T10:30:00.000Z` |
| Money | Integer minor units plus ISO 4217 `currency` |

The OpenAPI 3.1 contract is planned at `api/openapi.yaml`. It must be updated alongside every endpoint change.

## 2. Authentication

Protected endpoints require:

```http
Authorization: Bearer <accessToken>
```

| Notation | Meaning |
| --- | --- |
| Public | No credentials required. |
| Cookie | Refresh token cookie required; no access token. |
| Bearer | Valid access token required. |
| Bearer + roles | Access token and one of the listed roles required. |
| Owner or staff | Bearer plus ownership check; `MANAGER`/`ADMIN` bypass ownership. |
| Signature | Public webhook with verified provider signature. |

See [Authentication API](authentication-api.md), [JWT verification](../security/jwt-verification.md), and [Role permissions](../security/role-permissions.md).

## 3. Success response envelope

Single resource:

```json
{
  "success": true,
  "message": "Package retrieved",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "name": "Wedding Feast"
  }
}
```

Collection:

```json
{
  "success": true,
  "message": "Packages retrieved",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

Rules:

- `success` is always present and boolean.
- `message` is a short human-readable confirmation.
- `data` is an object, array, or `null`.
- `meta` is present only for paginated responses.

## 4. Error response envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "email": ["Must be a valid email address"]
    }
  },
  "requestId": "01JQ8Z3V7K2M4N6P8R0T2V4X6Z"
}
```

Rules:

- HTTP status and `error.code` are both stable contract elements.
- `details` is optional and keyed by field path.
- `requestId` is always present and safe to share with support.
- No stack traces, provider secrets, or internal error strings are returned.

## 5. Error code catalog

| Code | Typical status | Meaning |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Input failed schema validation. |
| `UNAUTHENTICATED` | 401 | No credentials supplied. |
| `INVALID_CREDENTIALS` | 401 | Email/password combination invalid. |
| `TOKEN_EXPIRED` | 401 | Access token expired. |
| `TOKEN_INVALID` | 401 | Signature, claims, or format invalid. |
| `TOKEN_REVOKED` | 401 | Refresh session revoked. |
| `ACCOUNT_SUSPENDED` | 403 | Account status is not `ACTIVE`. |
| `INSUFFICIENT_PERMISSION` | 403 | Role lacks required permission. |
| `FORBIDDEN` | 403 | Operation not allowed in current context. |
| `NOT_FOUND` | 404 | Resource absent or not visible. |
| `CONFLICT` | 409 | Duplicate unique value, e.g. email or slug. |
| `BOOKING_CONFLICT` | 409 | Package unavailable for the requested date. |
| `PAYMENT_CONFLICT` | 409 | Duplicate or already completed payment operation. |
| `CAPACITY_EXCEEDED` | 422 | Guest count outside package capacity. |
| `BUSINESS_RULE_VIOLATION` | 422 | Domain rule failed, e.g. lead time. |
| `STATE_TRANSITION_INVALID` | 422 | Disallowed status change. |
| `IDEMPOTENCY_CONFLICT` | 409 | Reused key with a different request body. |
| `RATE_LIMITED` | 429 | Too many requests. |
| `INTERNAL_ERROR` | 500 | Unexpected server failure. |
| `SERVICE_UNAVAILABLE` | 503 | Required integration unavailable. |
| `AI_PROVIDER_ERROR` | 502/503 | AI provider failed or timed out. |

## 6. Pagination

Request parameters:

| Parameter | Type | Default | Max |
| --- | --- | --- | --- |
| `page` | integer ≥ 1 | 1 | — |
| `limit` | integer 1–100 | 20 | 100 |
| `sort` | string | Endpoint-specific | — |
| `order` | `asc` / `desc` | `desc` | — |

Sort strings are allowlisted per endpoint. Unknown sort fields return `VALIDATION_ERROR`.

`meta` always includes `page`, `limit`, `total`, `totalPages`, `hasNext`, and `hasPrev`.

## 7. Filtering conventions

| Parameter style | Example | Notes |
| --- | --- | --- |
| Exact enum | `status=CONFIRMED` | Values from [Domain status](../database/schemas.md). |
| Date range | `from=2026-12-01&to=2026-12-31` | Inclusive UTC dates. |
| Text search | `q=wedding` | Applied only to allowlisted fields. |
| Boolean | `includeInactive=true` | Staff only where applicable. |
| Identifier | `categoryId=<ObjectId>` | 24-character hex. |

Extra/unknown query parameters are rejected rather than ignored.

## 8. Idempotency

`POST /api/v1/bookings` and `POST /api/v1/payments/checkout` accept:

```http
Idempotency-Key: 4f1c8e2a-9b3d-4c7e-8a1f-2d6b5c9e0a44
```

- Clients may use a UUID v4.
- Replaying the same key with the same payload returns the original result.
- Reusing the key with a different payload returns `IDEMPOTENCY_CONFLICT`.
- Keys are scoped to the authenticated user and endpoint.

## 9. Resource identifiers and serialization

- Public identifiers are 24-character lowercase hex `ObjectId` strings.
- `id` is used in responses; `_id` is never exposed.
- Slugs follow `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Booking numbers follow `CP-YYYYMMDD-####` (illustrative format).
- Amounts are integers in minor units; clients format currency for display.

## 10. Route index

| Area | Endpoints | Contract |
| --- | --- | --- |
| Authentication | 9 | [Authentication API](authentication-api.md) |
| Users | 8 | [User API](user-api.md) |
| Categories | 6 | [Category API](category-api.md) |
| Packages | 8 | [Package API](package-api.md) |
| Bookings | 9 | [Booking API](booking-api.md) |
| Payments | 6 | [Payment API](payment-api.md) |
| Manager | 8 | [Manager API](manager-api.md) |
| AI | 4 | [AI API](ai-api.md) |
| Health | 2 | Described in [Backend routes](../backend/routes.md) |

Total: **58 versioned endpoints** plus 2 health endpoints. The authoritative registry is [Backend routes](../backend/routes.md).

## 11. Request/response consistency rules

1. Examples in all API documents use the envelopes above.
2. Field names in examples must match [Schemas](../database/schemas.md).
3. Status codes must match [Backend controllers](../backend/controllers.md).
4. Role references must match [Role permissions](../security/role-permissions.md).
5. Never document a response field that the schema does not define.

## 12. Related documents

- [System architecture](../system-architecture.md)
- [Backend routes](../backend/routes.md)
- [Frontend API integration](../frontend/api-integration.md)
- [Schemas](../database/schemas.md)
