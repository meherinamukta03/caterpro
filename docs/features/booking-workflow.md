---
title: Booking Workflow
status: Planned
last_reviewed: 2026-12-19
---

# Booking Workflow

> **Status: Planned.** No workflow exists yet. This is the target behavior.

## 1. Purpose

The booking workflow is the core lifecycle of CaterPro. It defines how a customer request becomes a confirmed catering engagement and how changes are handled.

Contract: [Booking API](../api/booking-api.md). Persistence: [Schemas](../database/schemas.md#6-bookings).

## 2. Actors

| Actor | Allowed actions |
| --- | --- |
| `CUSTOMER` | Create, view own, edit while pending, cancel own, reschedule while pending. |
| `MANAGER` | View all, confirm, reject, set status, assign manager, cancel, reschedule. |
| `ADMIN` | Same as manager. |
| System | Append timeline entries, evaluate payment side effects, send notifications. |

## 3. State machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : save draft (planned)
    DRAFT --> PENDING : submit
    PENDING --> CONFIRMED : manager confirms
    PENDING --> REJECTED : manager rejects
    PENDING --> CANCELLED : customer or staff cancels
    CONFIRMED --> IN_PROGRESS : manager starts service
    CONFIRMED --> CANCELLED : staff cancels
    IN_PROGRESS --> COMPLETED : manager completes
    IN_PROGRESS --> CANCELLED : staff cancels
    COMPLETED --> [*]
    CANCELLED --> [*]
    REJECTED --> [*]
```

`DRAFT` is part of the planned domain enum. Public API creation produces `PENDING`; a draft-saving endpoint is **Planned / Not Specified** and is not in the route registry.

## 4. Allowed transitions

| From | To | Actor | API operation |
| --- | --- | --- | --- |
| `DRAFT` | `PENDING` | Customer | Submit draft (endpoint unspecified) |
| `PENDING` | `CONFIRMED` | Manager/Admin | `POST /bookings/:id/confirm` |
| `PENDING` | `REJECTED` | Manager/Admin | `PATCH /bookings/:id/status` with reason |
| `PENDING` | `CANCELLED` | Customer/Staff | `POST /bookings/:id/cancel` |
| `CONFIRMED` | `IN_PROGRESS` | Manager/Admin | `PATCH /bookings/:id/status` |
| `CONFIRMED` | `CANCELLED` | Staff | `POST /bookings/:id/cancel` |
| `IN_PROGRESS` | `COMPLETED` | Manager/Admin | `PATCH /bookings/:id/status` |
| `IN_PROGRESS` | `CANCELLED` | Staff | `POST /bookings/:id/cancel` |

All other transitions return `422 STATE_TRANSITION_INVALID`.

## 5. Creation rules

1. The package must exist, be active, and not be soft-deleted.
2. `event.guestCount` must be within `package.capacity`.
3. `event.date` must satisfy `package.leadTimeHours`.
4. `event.date` must not be in `availability.unavailableDates` or a `weeklyBlackout` weekday.
5. The package must not already have a conflicting active booking for the same date (planned conflict rule).
6. Pricing is computed server-side from the package pricing type and guest count.
7. `bookingNumber` is generated server-side and unique.
8. Initial `status` is `PENDING`; initial `paymentStatus` is `UNPAID`.
9. A timeline entry is appended with `status: PENDING` and actor `customerId`.
10. `Idempotency-Key` protects against duplicate creation on retry.

## 6. Sequencing

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as API booking service
    participant P as Package service read model
    participant D as MongoDB
    participant N as Notification handler

    C->>A: POST /bookings
    A->>P: Validate package, capacity, availability
    P-->>A: Package snapshot and pricing rules
    A->>D: Compute total, insert booking PENDING
    A->>D: Append timeline entry
    A-->>C: 201 booking detail
    A->>N: booking.created event
    N->>N: Queue confirmation email (planned)
```

## 7. Side effects by transition

| Transition | Side effects |
| --- | --- |
| Create | Timeline entry, `booking.created` event, notification (planned). |
| Confirm | Timeline entry, `booking.confirmed` event, notification (planned). |
| Reject | Timeline entry with reason, notification (planned). |
| Cancel | `cancellation` object, timeline entry, refund eligibility check, `booking.cancelled` event. |
| Reschedule | New date validation, timeline entry, notification (planned). |
| Complete | Timeline entry, dashboard aggregates reflect completion. |

## 8. Payment status interaction

`bookings.status` and `bookings.paymentStatus` are independent but coordinated:

- `UNPAID` at creation.
- Payment service sets `PAID`, `PARTIAL`, `FAILED`, or `REFUNDED` from verified events.
- Confirmation is a staff decision and is not automatically blocked by payment status unless a business rule is configured (**Design Decision pending**).
- Cancellation triggers refund evaluation for `PAID`/`PARTIAL` bookings.

See [Payment workflow](payment-workflow.md).

## 9. Edit rules

| Field group | Customer | Staff |
| --- | --- | --- |
| `event.name`, `event.notes`, `event.venue` | Only while `PENDING`/`DRAFT` | Allowed in active states |
| `event.date`, `event.startTime` | Via reschedule endpoint only | Via reschedule endpoint |
| `contact` | Only while `PENDING`/`DRAFT` | Allowed |
| `status` | Never directly | Via documented transitions |
| `pricing` | Never | Never |
| `assignedManagerId` | Never | Allowed |

## 10. Ownership and visibility

- Customers can only see bookings where `customerId` equals their `id`.
- Staff see all bookings via `/manager/*` or `scope=all`.
- Cross-customer id access returns `404 NOT_FOUND` to avoid leaking existence.
- The API re-checks ownership regardless of UI state.

## 11. Error scenarios

| Scenario | Response |
| --- | --- |
| Package unavailable on date | `409 BOOKING_CONFLICT` |
| Guest count out of range | `422 CAPACITY_EXCEEDED` |
| Lead time not met | `422 BUSINESS_RULE_VIOLATION` |
| Invalid transition | `422 STATE_TRANSITION_INVALID` |
| Cancel already cancelled booking | `422 STATE_TRANSITION_INVALID` |
| Unknown booking | `404 NOT_FOUND` |
| Duplicate retry | Original result replayed when `Idempotency-Key` matches |

## 12. Frontend touchpoints

| Page | API calls |
| --- | --- |
| `/packages/[slug]` | `GET /packages/:slug` |
| `/dashboard/bookings/new` | `POST /bookings`, then `POST /payments/checkout` |
| `/dashboard/bookings` | `GET /bookings` |
| `/dashboard/bookings/[id]` | `GET /bookings/:id`, `GET /bookings/:id/timeline`, `GET /payments/booking/:bookingId` |
| `/manager/bookings/[id]` | `GET /manager/bookings/:id`, confirm/status endpoints |

See [Routing](../frontend/routing.md).

## 13. Related documents

- [Booking API](../api/booking-api.md)
- [Payment workflow](payment-workflow.md)
- [Role permissions](../security/role-permissions.md)
- [Aggregation](../database/aggregation.md)
