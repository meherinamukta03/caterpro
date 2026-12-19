---
title: Booking API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Booking API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path

```text
/api/v1/bookings
```

## 2. Booking detail shape (planned)

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c20",
  "bookingNumber": "CP-20261219-0001",
  "customer": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com"
  },
  "package": {
    "id": "65b1f2a4c9d4e13f8a7b2c11",
    "name": "Wedding Feast",
    "slug": "wedding-feast"
  },
  "packageSnapshot": {
    "name": "Wedding Feast",
    "basePriceMinor": 15000000,
    "currency": "BDT"
  },
  "event": {
    "name": "Rahman Wedding",
    "type": "WEDDING",
    "date": "2027-01-15",
    "startTime": "18:00",
    "endTime": "23:00",
    "venue": "Grand Hall",
    "address": {
      "line1": "12 Green Road",
      "city": "Dhaka",
      "country": "BD"
    },
    "guestCount": 120,
    "notes": null
  },
  "pricing": {
    "currency": "BDT",
    "unitPriceMinor": 150000,
    "quantity": 120,
    "subtotalMinor": 18000000,
    "discountMinor": 0,
    "taxMinor": 0,
    "serviceFeeMinor": 0,
    "totalMinor": 18000000
  },
  "status": "PENDING",
  "paymentStatus": "UNPAID",
  "paymentId": null,
  "assignedManagerId": null,
  "contact": {
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com",
    "phone": "+8801712345678"
  },
  "timeline": [
    {
      "status": "PENDING",
      "at": "2026-12-19T10:30:00.000Z",
      "by": "65b1f2a4c9d4e13f8a7b2c10",
      "note": "Booking created"
    }
  ],
  "cancellation": null,
  "createdAt": "2026-12-19T10:30:00.000Z",
  "updatedAt": "2026-12-19T10:30:00.000Z"
}
```

See [Schemas](../database/schemas.md) and [Booking workflow](../features/booking-workflow.md).

## 3. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| POST | `/bookings` | Bearer | Create a booking. |
| GET | `/bookings` | Bearer | List own bookings (scope filters for staff). |
| GET | `/bookings/:id` | Owner or staff | Booking detail. |
| PATCH | `/bookings/:id` | Owner (limited) or staff | Update event details/notes. |
| POST | `/bookings/:id/cancel` | Owner or staff | Cancel a booking. |
| POST | `/bookings/:id/confirm` | `MANAGER`, `ADMIN` | Confirm a pending booking. |
| PATCH | `/bookings/:id/status` | `MANAGER`, `ADMIN` | Apply allowed transition. |
| POST | `/bookings/:id/reschedule` | Owner (limited) or staff | Request a new event date. |
| GET | `/bookings/:id/timeline` | Owner or staff | Timeline entries. |

## 4. POST `/bookings`

Supports `Idempotency-Key`. See [API overview](api-overview.md).

**Request body**

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `packageId` | ObjectId | Yes | Must reference an active package. |
| `event.name` | string | Yes | 2–120 characters. |
| `event.type` | enum | Yes | `WEDDING`, `CORPORATE`, `BIRTHDAY`, `OTHER`. |
| `event.date` | ISO date | Yes | Must satisfy package lead time. |
| `event.startTime` | `HH:mm` | Yes | 24-hour format. |
| `event.endTime` | `HH:mm` | No | Must be after `startTime`. |
| `event.venue` | string | Yes | Venue name. |
| `event.address` | object | No | `line1`, `line2`, `city`, `state`, `postalCode`, `country`. |
| `event.guestCount` | integer | Yes | Within package capacity. |
| `event.notes` | string | No | Max length planned 1000. |
| `contact.name` | string | Yes | Contact for the event. |
| `contact.email` | string | Yes | Valid email. |
| `contact.phone` | string | Yes | E.164-style. |

```json
{
  "packageId": "65b1f2a4c9d4e13f8a7b2c11",
  "event": {
    "name": "Rahman Wedding",
    "type": "WEDDING",
    "date": "2027-01-15",
    "startTime": "18:00",
    "venue": "Grand Hall",
    "address": { "line1": "12 Green Road", "city": "Dhaka", "country": "BD" },
    "guestCount": 120
  },
  "contact": {
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com",
    "phone": "+8801712345678"
  }
}
```

**Success 201:** full booking detail shape with `status: "PENDING"` and `paymentStatus: "UNPAID"`.

The server computes `pricing.totalMinor`; client-supplied pricing fields are rejected.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid fields. |
| 404 | `NOT_FOUND` | Package unavailable or deleted. |
| 409 | `BOOKING_CONFLICT` | Package already booked for that date. |
| 422 | `CAPACITY_EXCEEDED` | Guest count outside capacity. |
| 422 | `BUSINESS_RULE_VIOLATION` | Lead time not satisfied. |
| 409 | `IDEMPOTENCY_CONFLICT` | Key reused with a different payload. |

## 5. GET `/bookings`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `status` | enum | Booking status. |
| `paymentStatus` | enum | Payment status. |
| `from`, `to` | ISO date | Event date range. |
| `scope` | `own` / `all` | `all` only for staff; default `own`. |
| `page`, `limit`, `sort`, `order` | Pagination | Standard. |

**Success 200**

```json
{
  "success": true,
  "message": "Bookings retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c20",
      "bookingNumber": "CP-20261219-0001",
      "eventName": "Rahman Wedding",
      "eventDate": "2027-01-15",
      "status": "PENDING",
      "paymentStatus": "UNPAID",
      "totalMinor": 18000000,
      "currency": "BDT"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

Non-staff callers always receive only their own bookings; a `scope=all` attempt returns `403`.

## 6. GET `/bookings/:id`

**Success 200:** full booking detail shape.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND` (also used when another customer's booking is requested).

## 7. PATCH `/bookings/:id`

Customers may edit `event.name`, `event.notes`, `event.venue`, and `contact` while status is `PENDING` or `DRAFT`. Staff may additionally edit `assignedManagerId`.

```json
{
  "event": { "notes": "Please include a vegetarian menu." }
}
```

**Success 200:** updated booking detail.

**Errors:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` (wrong owner/status), `404 NOT_FOUND`, `422 STATE_TRANSITION_INVALID`.

## 8. POST `/bookings/:id/cancel`

```json
{ "reason": "Event postponed" }
```

**Success 200:** updated booking detail with `status: "CANCELLED"` and a `cancellation` object.

```json
{
  "success": true,
  "message": "Booking cancelled",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c20",
    "status": "CANCELLED",
    "cancellation": {
      "reason": "Event postponed",
      "cancelledAt": "2026-12-19T12:00:00.000Z",
      "cancelledBy": "65b1f2a4c9d4e13f8a7b2c10"
    }
  }
}
```

Refund eligibility is evaluated by the payment service; see [Payment workflow](../features/payment-workflow.md).

**Errors:** `404 NOT_FOUND`, `422 STATE_TRANSITION_INVALID`.

## 9. POST `/bookings/:id/confirm`

**Auth:** `MANAGER`, `ADMIN`. Body may contain an optional `note`.

**Success 200**

```json
{
  "success": true,
  "message": "Booking confirmed",
  "data": { "id": "65b1f2a4c9d4e13f8a7b2c20", "status": "CONFIRMED" }
}
```

Only `PENDING` bookings can be confirmed.

## 10. PATCH `/bookings/:id/status`

**Auth:** `MANAGER`, `ADMIN`.

```json
{
  "status": "IN_PROGRESS",
  "note": "Setup started"
}
```

Allowed target states depend on the current state; see [Booking workflow](../features/booking-workflow.md). The server rejects invalid transitions.

**Success 200:** updated booking detail.

**Errors:** `400 VALIDATION_ERROR`, `422 STATE_TRANSITION_INVALID`, `404 NOT_FOUND`.

## 11. POST `/bookings/:id/reschedule`

```json
{
  "date": "2027-01-22",
  "startTime": "19:00",
  "reason": "Venue changed"
}
```

**Success 200:** updated booking detail with a new timeline entry.

**Errors:** `409 BOOKING_CONFLICT`, `422 BUSINESS_RULE_VIOLATION`, `422 STATE_TRANSITION_INVALID`.

## 12. GET `/bookings/:id/timeline`

**Success 200**

```json
{
  "success": true,
  "message": "Timeline retrieved",
  "data": [
    {
      "status": "PENDING",
      "at": "2026-12-19T10:30:00.000Z",
      "by": "65b1f2a4c9d4e13f8a7b2c10",
      "note": "Booking created"
    }
  ]
}
```

Entries are immutable and returned in ascending `at` order.

## 13. Related documents

- [Booking workflow feature](../features/booking-workflow.md)
- [Payment API](payment-api.md)
- [Aggregation](../database/aggregation.md)
- [Routes](../backend/routes.md)
