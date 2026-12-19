---
title: Payment API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Payment API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path

```text
/api/v1/payments
```

## 2. Payment shape (planned)

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c30",
  "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
  "customerId": "65b1f2a4c9d4e13f8a7b2c10",
  "provider": "STRIPE",
  "providerRef": "<provider-session-id>",
  "amountMinor": 18000000,
  "currency": "BDT",
  "status": "SUCCEEDED",
  "method": "CARD",
  "checkoutUrl": null,
  "paidAt": "2026-12-19T11:05:00.000Z",
  "failureReason": null,
  "refunds": [],
  "metadata": {},
  "createdAt": "2026-12-19T11:00:00.000Z",
  "updatedAt": "2026-12-19T11:05:00.000Z"
}
```

Provider names in examples are illustrative; the configured provider is controlled by environment variables. See [Payment workflow](../features/payment-workflow.md).

## 3. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| POST | `/payments/checkout` | Bearer | Create a checkout session. |
| GET | `/payments` | Bearer | List payments. |
| GET | `/payments/:id` | Owner or staff | Payment detail. |
| GET | `/payments/booking/:bookingId` | Owner or staff | Payments for a booking. |
| POST | `/payments/:id/refund` | `MANAGER`, `ADMIN` | Refund all or part. |
| POST | `/payments/webhook/:provider` | Signature | Receive provider events. |

## 4. POST `/payments/checkout`

Supports `Idempotency-Key`.

**Request body**

```json
{
  "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
  "provider": "STRIPE",
  "successUrl": "https://app.example.invalid/dashboard/bookings/65b1f2a4c9d4e13f8a7b2c20?payment=success",
  "cancelUrl": "https://app.example.invalid/dashboard/bookings/65b1f2a4c9d4e13f8a7b2c20?payment=cancelled"
}
```

Rules:

- `amountMinor` is recomputed from `booking.pricing.totalMinor`; a client-supplied amount is rejected.
- Redirect URLs must match the configured frontend origin allowlist.
- Only one active checkout per booking is allowed.

**Success 201**

```json
{
  "success": true,
  "message": "Checkout created",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c30",
    "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
    "provider": "STRIPE",
    "providerRef": "<provider-session-id>",
    "amountMinor": 18000000,
    "currency": "BDT",
    "status": "INITIATED",
    "checkoutUrl": "https://checkout.example.invalid/session/<id>",
    "createdAt": "2026-12-19T11:00:00.000Z"
  }
}
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid body or redirect URL. |
| 403 | `FORBIDDEN` | Booking belongs to another customer. |
| 404 | `NOT_FOUND` | Unknown booking. |
| 409 | `PAYMENT_CONFLICT` | Active checkout already exists. |
| 422 | `BUSINESS_RULE_VIOLATION` | Booking status does not allow payment. |
| 503 | `SERVICE_UNAVAILABLE` | Provider unavailable. |

## 5. GET `/payments`

**Query parameters:** `status`, `provider`, `method`, `from`, `to`, `scope` (`own`/`all`, staff only), standard pagination.

**Success 200:** paginated array of payment shapes with standard `meta`.

## 6. GET `/payments/:id`

**Success 200:** payment shape.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND` (including cross-owner access by customers).

## 7. GET `/payments/booking/:bookingId`

Returns all payments attempted for a booking, newest first.

**Success 200**

```json
{
  "success": true,
  "message": "Payments retrieved",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

## 8. POST `/payments/:id/refund`

**Auth:** `MANAGER`, `ADMIN`.

```json
{
  "amountMinor": 450000,
  "reason": "Catering shortfall"
}
```

Omit `amountMinor` for a full refund of the remaining refundable amount.

**Success 200**

```json
{
  "success": true,
  "message": "Refund issued",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c30",
    "status": "PARTIALLY_REFUNDED",
    "refunds": [
      {
        "id": "65b1f2a4c9d4e13f8a7b2c31",
        "amountMinor": 450000,
        "reason": "Catering shortfall",
        "providerRef": "<provider-refund-id>",
        "createdAt": "2026-12-20T09:00:00.000Z"
      }
    ]
  }
}
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 403 | `INSUFFICIENT_PERMISSION` | Caller is not staff. |
| 404 | `NOT_FOUND` | Unknown payment. |
| 409 | `PAYMENT_CONFLICT` | Payment not in a refundable state. |
| 422 | `BUSINESS_RULE_VIOLATION` | Amount exceeds refundable amount. |

## 9. POST `/payments/webhook/:provider`

**Auth:** public route with signature verification. `:provider` must match a configured provider identifier.

**Headers (planned)**

| Header | Purpose |
| --- | --- |
| `X-Provider-Signature` | Signature of the raw body. |
| `X-Provider-Event-Id` | Provider event identifier for deduplication. |

**Example event payload (provider-agnostic normalized form)**

```json
{
  "id": "<provider-event-id>",
  "type": "payment.succeeded",
  "data": {
    "providerRef": "<provider-session-id>",
    "amountMinor": 18000000,
    "currency": "BDT",
    "paidAt": "2026-12-19T11:05:00.000Z"
  }
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Webhook processed",
  "data": { "eventId": "<provider-event-id>", "duplicate": false }
}
```

A repeated event returns the same 200 response with `duplicate: true`; it must not mutate state twice.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Unparseable or unsupported event. |
| 401 | `TOKEN_INVALID` | Invalid signature. |
| 404 | `NOT_FOUND` | Unknown provider path. |
| 500 | `INTERNAL_ERROR` | Retryable processing failure; provider should retry. |

The raw request body is required for signature verification. See [Controllers](../backend/controllers.md).

## 10. Status transitions

| From | To | Trigger |
| --- | --- | Webhook |
| `INITIATED` | `PENDING`, `FAILED` | Webhook |
| `PENDING` | `SUCCEEDED`, `FAILED` | Webhook |
| `SUCCEEDED` | `REFUNDED`, `PARTIALLY_REFUNDED` | Refund API |
| `PARTIALLY_REFUNDED` | `REFUNDED` | Refund API |

See [Payment workflow](../features/payment-workflow.md).

## 11. Related documents

- [Payment workflow feature](../features/payment-workflow.md)
- [Booking API](booking-api.md)
- [Schemas](../database/schemas.md)
- [Routes](../backend/routes.md)
