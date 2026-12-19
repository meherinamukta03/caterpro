---
title: Role Permissions
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Role Permissions

> **Status: Design Specification — Planned.** This is the canonical authorization matrix. No enforcement code exists yet.

## 1. Roles

| Role | Description |
| --- | --- |
| `CUSTOMER` | Self-service end user. |
| `MANAGER` | Catering operations staff. |
| `ADMIN` | System administrator; superset of manager permissions. |

Role values are uppercase strings defined in `api/src/constants/roles.ts`. Self-registration always creates `CUSTOMER`.

## 2. Permission matrix

Legend: `✓` granted, `—` not granted, `O` granted with ownership restriction.

| Permission | CUSTOMER | MANAGER | ADMIN |
| --- | --- | --- | --- |
| `auth.self` | ✓ | ✓ | ✓ |
| `users.read.self` | O | O | O |
| `users.update.self` | O | O | O |
| `users.read.all` | — | — | ✓ |
| `users.update.all` | — | — | ✓ |
| `users.delete` | — | — | ✓ |
| `users.role` | — | — | ✓ |
| `users.status` | — | — | ✓ |
| `categories.read` | ✓ | ✓ | ✓ |
| `categories.write` | — | ✓ | ✓ |
| `packages.read` | ✓ | ✓ | ✓ |
| `packages.write` | — | ✓ | ✓ |
| `bookings.create` | ✓ | ✓ | ✓ |
| `bookings.read.self` | O | O | O |
| `bookings.read.all` | — | ✓ | ✓ |
| `bookings.update.self` | O | O | O |
| `bookings.update.all` | — | ✓ | ✓ |
| `bookings.confirm` | — | ✓ | ✓ |
| `bookings.status` | — | ✓ | ✓ |
| `bookings.cancel.self` | O | O | O |
| `bookings.cancel.all` | — | ✓ | ✓ |
| `bookings.reschedule.self` | O | O | O |
| `bookings.reschedule.all` | — | ✓ | ✓ |
| `bookings.timeline.self` | O | O | O |
| `payments.create` | ✓ | ✓ | ✓ |
| `payments.read.self` | O | O | O |
| `payments.read.all` | — | ✓ | ✓ |
| `payments.refund` | — | ✓ | ✓ |
| `manager.dashboard` | — | ✓ | ✓ |
| `manager.reports` | — | ✓ | ✓ |
| `manager.customers` | — | ✓ | ✓ |
| `ai.use` | ✓ | ✓ | ✓ |
| `ai.summarize` | — | ✓ | ✓ |
| `audit.read` | — | — | ✓ |

## 3. Endpoint to permission mapping

### 3.1 Authentication (`/api/v1/auth`)

| Endpoint | Requirement |
| --- | --- |
| `POST /register` | Public; role forced to `CUSTOMER`. |
| `POST /login` | Public. |
| `POST /refresh` | Refresh cookie. |
| `POST /logout` | Refresh cookie / `auth.self`. |
| `GET /me` | `auth.self`. |
| `POST /forgot-password` | Public. |
| `POST /reset-password` | Reset token. |
| `PATCH /change-password` | `auth.self`. |
| `POST /verify-email` | Verification token. |

### 3.2 Users (`/api/v1/users`)

| Endpoint | Requirement |
| --- | --- |
| `GET /me` | `users.read.self` |
| `PATCH /me` | `users.update.self` |
| `GET /` | `users.read.all` |
| `GET /:id` | `users.read.all` |
| `PATCH /:id` | `users.update.all` |
| `DELETE /:id` | `users.delete` |
| `PATCH /:id/role` | `users.role` |
| `PATCH /:id/status` | `users.status` |

### 3.3 Categories (`/api/v1/categories`)

| Endpoint | Requirement |
| --- | --- |
| `GET /` | Public (`categories.read`) |
| `GET /:slug` | Public (`categories.read`) |
| `POST /` | `categories.write` |
| `PATCH /:id` | `categories.write` |
| `DELETE /:id` | `categories.write` |
| `PATCH /:id/active` | `categories.write` |

### 3.4 Packages (`/api/v1/packages`)

| Endpoint | Requirement |
| --- | --- |
| `GET /` | Public (`packages.read`) |
| `GET /:slug` | Public (`packages.read`) |
| `POST /` | `packages.write` |
| `PATCH /:id` | `packages.write` |
| `DELETE /:id` | `packages.write` |
| `PATCH /:id/availability` | `packages.write` |
| `POST /:id/images` | `packages.write` |
| `DELETE /:id/images/:imageId` | `packages.write` |

### 3.5 Bookings (`/api/v1/bookings`)

| Endpoint | Requirement |
| --- | --- |
| `POST /` | `bookings.create` |
| `GET /` | `bookings.read.self`; `scope=all` requires `bookings.read.all` |
| `GET /:id` | `bookings.read.self` + ownership, or `bookings.read.all` |
| `PATCH /:id` | `bookings.update.self` (pending only) or `bookings.update.all` |
| `POST /:id/cancel` | `bookings.cancel.self` + ownership, or `bookings.cancel.all` |
| `POST /:id/confirm` | `bookings.confirm` |
| `PATCH /:id/status` | `bookings.status` |
| `POST /:id/reschedule` | `bookings.reschedule.self` + ownership, or `bookings.reschedule.all` |
| `GET /:id/timeline` | `bookings.timeline.self` + ownership, or `bookings.read.all` |

### 3.6 Payments (`/api/v1/payments`)

| Endpoint | Requirement |
| --- | --- |
| `POST /checkout` | `payments.create` + booking ownership |
| `GET /` | `payments.read.self`; `scope=all` requires `payments.read.all` |
| `GET /:id` | `payments.read.self` + ownership, or `payments.read.all` |
| `GET /booking/:bookingId` | `payments.read.self` + booking ownership, or `payments.read.all` |
| `POST /:id/refund` | `payments.refund` |
| `POST /webhook/:provider` | Signature verification; no role |

### 3.7 Manager (`/api/v1/manager`)

| Endpoint | Requirement |
| --- | --- |
| `GET /dashboard` | `manager.dashboard` |
| `GET /bookings` | `bookings.read.all` |
| `GET /bookings/:id` | `bookings.read.all` |
| `GET /payments` | `payments.read.all` |
| `GET /customers` | `manager.customers` |
| `GET /customers/:id` | `manager.customers` |
| `GET /reports/revenue` | `manager.reports` |
| `GET /reports/packages` | `manager.reports` |

### 3.8 AI (`/api/v1/ai`)

| Endpoint | Requirement |
| --- | --- |
| `POST /chat` | `ai.use` |
| `POST /recommendations` | `ai.use` |
| `GET /suggestions/:bookingId` | `ai.use` + booking ownership or `bookings.read.all` |
| `POST /summarize-booking` | `ai.summarize` |

### 3.9 Health

| Endpoint | Requirement |
| --- | --- |
| `GET /health` | Public |
| `GET /health/ready` | Public |

## 4. Implementation rules

1. Middleware checks the route permission; services check ownership and state.
2. A role claim in a JWT is not sufficient for sensitive operations; re-read the current role from `users`.
3. UI hiding is not authorization. See [Frontend authentication](../frontend/authentication.md).
4. Deny by default: an endpoint without an explicit permission entry must not be exposed.
5. Ownership failures on customer resources return `404 NOT_FOUND` when revealing existence would leak data.
6. Role changes revoke sessions and are recorded in `audit_logs`.

## 5. Special cases

| Case | Rule |
| --- | --- |
| Manager as booking customer | May use self-service endpoints; ownership still applies unless the staff permission is explicitly used. |
| Admin audit access | `audit.read` is admin-only; no read endpoint is currently in the route registry. Status: Planned / Not Specified. |
| Service-to-service calls | None planned; all calls are user-authenticated or signature-verified webhooks. |
| Public package visibility | `availability.isActive` and `deletedAt` control visibility regardless of role. |

## 6. Test matrix requirement

Planned tests must exercise every endpoint in [Backend routes](../backend/routes.md) with:

- no token → 401;
- `CUSTOMER` → allowed/denied per matrix;
- `MANAGER` → allowed/denied per matrix;
- `ADMIN` → allowed/denied per matrix;
- cross-customer resource access where ownership applies.

## 7. Related documents

- [Authorization](../backend/authorization.md)
- [Security overview](security-overview.md)
- [Routes](../backend/routes.md)
- [JWT verification](jwt-verification.md)
