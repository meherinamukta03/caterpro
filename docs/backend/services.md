---
title: Backend Services
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Services

> **Status: Design Specification — Planned.** No services exist yet.

## 1. Responsibility

Services own business rules. They receive plain DTOs and return domain results. They never receive Express `req` or `res`.

A service must:

1. Validate domain invariants beyond schema validation.
2. Enforce state transitions.
3. Coordinate repository and integration calls.
4. Define transaction boundaries.
5. Throw typed `AppError` values.
6. Emit domain events for secondary effects.

## 2. Service inventory

### 2.1 `auth.service.ts`

| Operation | Rules |
| --- | --- |
| `register(input)` | Normalize email, hash password, create `CUSTOMER`, reject duplicate email. |
| `login(input)` | Verify credentials, check `status === ACTIVE`, issue token pair, record `lastLoginAt`. |
| `refresh(refreshToken)` | Hash token, rotate session, detect reuse, issue new access token. |
| `logout(sessionId)` | Revoke current refresh session. |
| `requestPasswordReset(email)` | Issue single-use reset token with TTL; neutral response regardless of account existence. |
| `resetPassword(token, newPassword)` | Validate TTL and single use, replace hash, revoke all sessions. |
| `changePassword(userId, ...)` | Verify current password, replace hash, optionally revoke other sessions. |
| `verifyEmail(token)` | Validate TTL and single use, set `emailVerifiedAt`. |

See [Backend authentication](authentication.md).

### 2.2 `user.service.ts`

| Operation | Rules |
| --- | --- |
| `getProfile(userId)` | Return sanitized projection. |
| `updateProfile(userId, patch)` | Allow name, phone, avatar, address, preferences; never role or status. |
| `listUsers(filters)` | Admin only; pagination and role/status filters. |
| `updateUser(id, patch)` | Admin only; sanitize output. |
| `changeRole(id, role)` | Admin only; emit `user.role.changed`; revoke sessions. |
| `setStatus(id, status)` | Admin only; suspension revokes sessions. |
| `softDelete(id)` | Admin only; set `deletedAt`, revoke sessions. |

### 2.3 `category.service.ts`

| Operation | Rules |
| --- | --- |
| `list(includeInactive)` | Sorted by `sortOrder`. |
| `getBySlug(slug)` | Public active only unless staff. |
| `create(input)` | Generate unique slug, assign `sortOrder`. |
| `update(id, patch)` | Slug changes must remain unique. |
| `setActive(id, isActive)` | Deactivating a category affects catalog visibility. |
| `softDelete(id)` | Reject when active packages still reference it. |

### 2.4 `package.service.ts`

| Operation | Rules |
| --- | --- |
| `list(filters)` | Only published, non-deleted packages for public callers. |
| `getBySlug(slug)` | Public detail with category lookup. |
| `create(input)` | Validate category exists, pricing consistency, capacity range. |
| `update(id, patch)` | Recompute derived availability flags. |
| `unpublish(id)` | Soft delete; existing bookings remain valid. |
| `setAvailability(id, patch)` | Manage blackout dates and weekly exclusions. |
| `addImage(id, file, meta)` | Validate MIME type and size; one primary image. |
| `removeImage(id, imageId)` | Reassign primary image if removed. |

See [Package management](../features/package-management.md).

### 2.5 `booking.service.ts`

| Operation | Rules |
| --- | --- |
| `create(userId, input)` | Check package availability, capacity, lead time, price; generate `bookingNumber`; status `PENDING`. |
| `listForUser(userId, filters)` | Ownership enforced in repository query. |
| `listForStaff(filters)` | Staff scope only; no ownership restriction. |
| `getById(id, principal)` | Ownership or staff check. |
| `update(id, patch, principal)` | Customer allowed only while `PENDING`/`DRAFT`; staff unrestricted within reason. |
| `confirm(id, actorId)` | Only from `PENDING`; append timeline. |
| `reject(id, actorId, reason)` | Only from `PENDING`; append timeline. |
| `cancel(id, actorId, reason)` | Allowed states per state machine; trigger refund evaluation. |
| `reschedule(id, input, principal)` | Validate new date and lead time; append timeline. |
| `setStatus(id, status, actorId)` | Validate transition; never trust client-supplied arbitrary status. |
| `appendTimeline(id, entry)` | Immutable audit of state changes. |

See [Booking workflow](../features/booking-workflow.md).

### 2.6 `payment.service.ts`

| Operation | Rules |
| --- | --- |
| `createCheckout(userId, input)` | Recompute amount from booking; reject duplicate active checkout; use idempotency key. |
| `list(filters, principal)` | Ownership or staff scope. |
| `getById(id, principal)` | Sanitized projection. |
| `getForBooking(bookingId, principal)` | Verify booking ownership. |
| `processWebhook(provider, event)` | Verify signature upstream, deduplicate by event id, update payment and booking. |
| `refund(id, input, actorId)` | Staff only; validate amount ≤ refundable amount; emit refund event. |
| `reconcileStale()` | Mark stale `PENDING` payments after configured timeout. |

See [Payment workflow](../features/payment-workflow.md).

### 2.7 `manager.service.ts`

Read-only service exposing dashboard, booking/payment lists, customer directory, and report aggregations. It uses repository-level projections and never mutates domain state. See [Dashboard](../features/dashboard.md) and [Aggregation](../database/aggregation.md).

### 2.8 `ai.service.ts`

| Operation | Rules |
| --- | --- |
| `chat(userId, input)` | Build constrained context, call adapter, validate response, persist conversation. |
| `recommend(userId, input)` | Retrieve candidate packages, build prompt, parse structured output, validate IDs against catalog. |
| `suggestForBooking(userId, bookingId)` | Use booking context with redaction; owner or staff. |
| `summarizeBooking(bookingId, actorId)` | Staff only; redact unnecessary personal data. |

See [AI assistant](../features/ai-assistant.md).

## 3. Business rule placement

| Rule | Owner |
| --- | --- |
| Email format, required fields | Zod validator |
| Unique email/slug | Model index + service conflict handling |
| Password hashing | `common/utils/password.ts` via auth service |
| Booking transition validity | Booking service |
| Price calculation | Booking service, never client |
| Payment status from provider | Payment service via verified webhook |
| Permission checks | `authorize` middleware plus service-level ownership checks |
| Pagination defaults | Query validator + response helper |

## 4. Idempotency

Mutation services accept an idempotency key where documented. The planned implementation stores a hash of the key with the request fingerprint and result for a bounded window. A replay with the same key and fingerprint returns the stored result; a different fingerprint returns `IDEMPOTENCY_CONFLICT`.

## 5. Domain events emitted

| Event | Service | Payload (minimal) |
| --- | --- | --- |
| `booking.created` | Booking | `bookingId`, `customerId`, `packageId` |
| `booking.confirmed` | Booking | `bookingId`, `actorId` |
| `booking.cancelled` | Booking | `bookingId`, `reason`, `actorId` |
| `payment.succeeded` | Payment | `paymentId`, `bookingId`, `amountMinor` |
| `payment.refunded` | Payment | `paymentId`, `amountMinor`, `actorId` |
| `user.role.changed` | User | `userId`, `oldRole`, `newRole`, `actorId` |

Events carry identifiers, not full documents.

## 6. Error catalog used by services

| Code | Meaning |
| --- | --- |
| `VALIDATION_ERROR` | Input failed schema validation. |
| `BUSINESS_RULE_VIOLATION` | Domain invariant failed, e.g. lead time. |
| `STATE_TRANSITION_INVALID` | Disallowed status change. |
| `BOOKING_CONFLICT` | Package unavailable for requested date. |
| `PAYMENT_CONFLICT` | Duplicate or already completed checkout. |
| `CAPACITY_EXCEEDED` | Guest count outside package range. |
| `NOT_FOUND` | Resource absent or not visible to caller. |
| `FORBIDDEN` | Caller lacks ownership or permission. |

## 7. Testing expectations

Service tests cover happy paths, every invalid transition, ownership failures, idempotent replay, provider failure, and event emission. See [Testing](../development/testing.md).

## 8. Related documents

- [Controllers](controllers.md)
- [Modules](modules.md)
- [Backend architecture](architecture.md)
- [API overview](../api/api-overview.md)
