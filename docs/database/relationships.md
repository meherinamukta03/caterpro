---
title: Database Relationships
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Database Relationships

> **Status: Design Specification — Planned.** No data or references exist yet.

## 1. Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ AI_CONVERSATIONS : owns
    USERS ||--o{ AUDIT_LOGS : acts
    USERS ||--o{ PACKAGES : authors
    CATEGORIES ||--o{ PACKAGES : groups
    CATEGORIES ||--o| CATEGORIES : parent_of
    PACKAGES ||--o{ BOOKINGS : booked_as
    BOOKINGS ||--o{ PAYMENTS : paid_by
    BOOKINGS ||--o| AI_CONVERSATIONS : contextualizes
```

## 2. Reference inventory

| From | Field | To | Cardinality | Enforced by |
| --- | --- | --- | --- | --- |
| `users` | — | — | Root entity | — |
| `refresh_tokens` | `userId` | `users._id` | Many-to-one | Auth service |
| `categories` | `parentId` | `categories._id` | Optional self-reference | Category service |
| `packages` | `categoryId` | `categories._id` | Many-to-one | Package service |
| `packages` | `createdBy` | `users._id` | Many-to-one | Package service |
| `bookings` | `customerId` | `users._id` | Many-to-one | Booking service |
| `bookings` | `packageId` | `packages._id` | Many-to-one | Booking service |
| `bookings` | `assignedManagerId` | `users._id` | Optional many-to-one | Booking service |
| `bookings` | `paymentId` | `payments._id` | Optional many-to-one | Payment service |
| `payments` | `bookingId` | `bookings._id` | Many-to-one | Payment service |
| `payments` | `customerId` | `users._id` | Many-to-one | Payment service |
| `ai_conversations` | `userId` | `users._id` | Many-to-one | AI service |
| `ai_conversations` | `bookingId` | `bookings._id` | Optional one-to-one-ish | AI service |
| `audit_logs` | `actorId` | `users._id` | Optional many-to-one | Platform logger |

MongoDB references are not foreign keys in the relational sense. Application services and repository queries are responsible for integrity.

## 3. Ownership rules

| Resource | Owning user | Staff override |
| --- | --- | --- |
| Booking | `customerId` | `MANAGER`, `ADMIN` |
| Payment | `customerId` | `MANAGER`, `ADMIN` |
| AI conversation | `userId` | `MANAGER`, `ADMIN` only with booking access |
| Profile | `users._id` | `ADMIN` |
| Package/category | No individual owner beyond `createdBy` | `MANAGER`, `ADMIN` |

Ownership filtering belongs in the repository for list queries and in the service for single-resource access. See [Authorization](../backend/authorization.md).

## 4. Cascade and deletion behavior

| Action | Behavior |
| --- | --- |
| User soft delete | Refresh sessions revoked; bookings and payments retained with `customerId` for audit. |
| Package unpublish (`deletedAt`) | Existing bookings retained; `packageSnapshot` preserves name and price. |
| Category delete | Rejected while active packages reference it. |
| Booking cancel | Status changes to `CANCELLED`; refund eligibility evaluated; timeline entry appended. |
| Payment refund | `refunds` entry appended; booking `paymentStatus` updated by payment service. |
| Conversation delete | Not exposed in the planned API; retention policy Unknown / Unavailable. |
| Audit log | Append-only; never deleted in normal flows. |

No hard-delete endpoint is planned for domain documents except explicit administrative cleanup (process Unknown / Unavailable).

## 5. Denormalized fields

| Field | Source | Reason | Refresh rule |
| --- | --- | --- | --- |
| `bookings.packageSnapshot` | `packages` at booking creation | Price/name must not change retroactively. | Never refreshed. |
| `bookings.paymentStatus` | `payments` | Fast booking list filtering. | Payment service on verified state change. |
| `bookings.paymentId` | `payments` | Link to latest successful payment. | Payment service on success. |
| `payments.customerId` | `bookings.customerId` | Ownership checks without join. | Set at checkout creation. |
| `packages.rating` | Future review aggregates | Display performance. | Recompute when reviews are introduced (not planned). |
| `users.lastLoginAt` | Auth service | Profile display. | Successful login. |

Denormalized fields are write-only by their owning service. No client may supply them.

## 6. Consistency rules

1. A booking cannot reference a deleted package at creation time.
2. A checkout cannot be created for a cancelled or completed booking.
3. Payment `amountMinor` must equal the referenced booking's `pricing.totalMinor` at checkout creation.
4. A successful payment sets booking `paymentStatus` to `PAID`; a full refund sets `REFUNDED`; a partial refund sets `PARTIAL`.
5. A booking's `status` and `paymentStatus` are independent; confirming a booking does not require payment unless a business rule is configured.
6. Role changes revoke refresh sessions but do not alter historical audit entries or booking ownership.
7. Timeline entries are immutable; corrections are appended as new entries.

## 7. Lookup patterns

```js
// Planned: customer bookings with package and payment context
db.bookings.aggregate([
  { $match: { customerId: customerObjectId, deletedAt: null } },
  { $sort: { createdAt: -1 } },
  { $lookup: { from: 'packages', localField: 'packageId', foreignField: '_id', as: 'package' } },
  { $lookup: { from: 'payments', localField: '_id', foreignField: 'bookingId', as: 'payments' } },
  { $unwind: { path: '$package', preserveNullAndEmptyArrays: true } },
]);
```

See [Aggregation](aggregation.md) for full pipelines.

## 8. Referential integrity checks (planned)

| Check | When | Failure response |
| --- | --- | --- |
| Package exists and active | Booking creation | `404 NOT_FOUND` |
| Guest count within capacity | Booking creation/reschedule | `422 CAPACITY_EXCEEDED` |
| Date not blacked out | Booking creation/reschedule | `409 BOOKING_CONFLICT` |
| Category exists | Package create/update | `422 BUSINESS_RULE_VIOLATION` |
| Booking owner matches caller | Checkout, detail, cancel | `404 NOT_FOUND` or `403 FORBIDDEN` |
| Refund ≤ refundable amount | Refund | `422 BUSINESS_RULE_VIOLATION` |

## 9. Related documents

- [Collections](collections.md)
- [Schemas](schemas.md)
- [Aggregation](aggregation.md)
- [Booking workflow](../features/booking-workflow.md)
- [Payment workflow](../features/payment-workflow.md)
