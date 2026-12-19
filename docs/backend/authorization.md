---
title: Backend Authorization
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Authorization

> **Status: Design Specification — Planned.** No authorization code exists yet.

## 1. Model

Authorization is role-based with named permissions and resource ownership checks.

```text
Role → Permissions → Route requirement → Service-level ownership check
```

The canonical matrix is [Role permissions](../security/role-permissions.md). Backend constants live in `api/src/constants/permissions.ts`.

## 2. Roles

| Role | Intended scope |
| --- | --- |
| `CUSTOMER` | Own profile, own bookings, own payments, AI self-service. |
| `MANAGER` | Catalog, categories, all bookings/payments, dashboard, reports. |
| `ADMIN` | All manager capabilities plus user and role administration. |

## 3. Enforcement layers

| Layer | Check | Example |
| --- | --- | --- |
| Middleware | Required permission for the route | `authorize('bookings.create')` |
| Service | Ownership of the loaded resource | booking.customerId === req.user.id |
| Repository | Query scoping | add `customerId` filter for non-staff |
| Model | Never responsible | models do not decide access |

Middleware alone is insufficient: a customer must not read another customer's booking even if both share the `bookings.read` permission.

## 4. Route requirements summary

| Permission | Routes |
| --- | --- |
| `auth.self` | `/auth/me`, `/auth/change-password`, `/auth/logout` |
| `users.read.self`, `users.update.self` | `/users/me` |
| `users.read.all`, `users.update.all`, `users.delete`, `users.role`, `users.status` | `/users` admin routes |
| `categories.read` | Public category routes |
| `categories.write` | Category mutations |
| `packages.read` | Public package routes |
| `packages.write` | Package mutations and image management |
| `bookings.create`, `bookings.read.self`, `bookings.update.self`, `bookings.cancel.self` | Customer booking routes |
| `bookings.read.all`, `bookings.update.all`, `bookings.confirm`, `bookings.status`, `bookings.cancel.all` | Staff booking routes |
| `payments.create`, `payments.read.self` | Customer payment routes |
| `payments.read.all`, `payments.refund` | Staff payment routes |
| `manager.dashboard`, `manager.reports` | `/manager/*` |
| `ai.use` | `/ai/chat`, `/ai/recommendations`, `/ai/suggestions/:bookingId` |
| `ai.summarize` | `/ai/summarize-booking` |

Full matrix: [Role permissions](../security/role-permissions.md).

## 5. Ownership rules

| Resource | Owner | Staff access |
| --- | --- | --- |
| Booking | `customerId` | `MANAGER`, `ADMIN` may read and act. |
| Payment | `customerId` (denormalized from booking) | `MANAGER`, `ADMIN` may read and refund. |
| Profile | `users._id` | `ADMIN` may read and update; manager access limited to customer directory read. |
| AI conversation | `userId` | `MANAGER`, `ADMIN` may read only when tied to a booking they can access. |
| Audit log | None | `ADMIN` only. |

Ownership is checked **after** loading the resource, so unknown ids and forbidden ids both produce a safe response. Prefer `404 NOT_FOUND` where revealing existence would leak information.

## 6. Field-level restrictions

| Field | Who may write |
| --- | --- |
| `users.role` | `ADMIN` only, via `/users/:id/role`. |
| `users.status` | `ADMIN` only, via `/users/:id/status`. |
| `users.passwordHash` | Auth service only. |
| `bookings.status` | Booking service only via documented transitions. |
| `bookings.paymentStatus` | Payment service only. |
| `payments.amountMinor` | Server-computed from booking; never client-supplied. |
| `packages.createdBy` | Server-set from authenticated user. |

## 7. Planned middleware usage

```ts
// Planned route chain
router.get(
  '/:id',
  authenticate,
  authorize('bookings.read.self', { ownership: 'self-or-staff' }),
  validate({ params: idParamSchema }),
  controller.getById,
);
```

```ts
// Planned service check
function assertCanReadBooking(booking, principal) {
  if (principal.role === 'CUSTOMER' && booking.customerId !== principal.id) {
    throw new AppError({ statusCode: 404, code: 'NOT_FOUND', message: 'Booking not found', isOperational: true });
  }
}
```

## 8. Role change behavior

Changing a user's role:

1. Requires `ADMIN`.
2. Writes `audit_logs`.
3. Revokes all refresh sessions for that user.
4. Requires the user to obtain a new access token reflecting the new role.

## 9. Denial semantics

| Situation | Response |
| --- | --- |
| No token | `401 UNAUTHENTICATED` |
| Invalid/expired token | `401 TOKEN_INVALID` / `TOKEN_EXPIRED` |
| Valid token, insufficient permission | `403 INSUFFICIENT_PERMISSION` |
| Valid token, wrong owner | `404 NOT_FOUND` when existence is sensitive |
| Suspended account | `403 ACCOUNT_SUSPENDED` |

## 10. Testing expectations

Planned authorization tests verify each role against every endpoint in [Routes](routes.md), plus cross-customer access attempts, staff access, field-level write attempts, and role-change session invalidation.

## 11. Related documents

- [Role permissions](../security/role-permissions.md)
- [Middleware](middleware.md)
- [Backend authentication](authentication.md)
- [Routes](routes.md)
