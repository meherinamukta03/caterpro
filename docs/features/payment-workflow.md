---
title: Payment Workflow
status: Planned
last_reviewed: 2026-12-19
---

# Payment Workflow

> **Status: Planned.** No payment integration exists yet.

## 1. Purpose

The payment workflow records checkout attempts, accepts authoritative provider events, and keeps booking payment status consistent without trusting client claims.

Contracts: [Payment API](../api/payment-api.md). Persistence: [Schemas](../database/schemas.md#7-payments).

## 2. Sequence

```mermaid
sequenceDiagram
    participant C as Customer
    participant W as Web app
    participant A as API payment service
    participant D as MongoDB
    participant P as Payment provider

    C->>W: Choose to pay
    W->>A: POST /payments/checkout with Idempotency-Key
    A->>D: Load booking, recompute amount
    A->>P: Create checkout session
    P-->>A: Session URL and provider reference
    A->>D: Insert payment INITIATED
    A-->>W: checkoutUrl
    W->>P: Redirect customer
    P->>A: Signed webhook event
    A->>A: Verify signature and dedupe event id
    A->>D: Update payment status
    A->>D: Update booking paymentStatus
    A-->>P: 200 acknowledgement
```

## 3. Payment state machine

```mermaid
stateDiagram-v2
    [*] --> INITIATED : checkout created
    INITIATED --> PENDING : provider acknowledges
    INITIATED --> FAILED : provider error
    PENDING --> SUCCEEDED : payment.succeeded webhook
    PENDING --> FAILED : payment.failed webhook
    SUCCEEDED --> PARTIALLY_REFUNDED : partial refund
    SUCCEEDED --> REFUNDED : full refund
    PARTIALLY_REFUNDED --> REFUNDED : remaining refund
    FAILED --> [*]
    REFUNDED --> [*]
```

## 4. Amount authority

- `payments.amountMinor` is computed from `bookings.pricing.totalMinor`.
- Client-supplied amounts are rejected with `VALIDATION_ERROR`.
- Currency comes from the booking pricing object.
- Provider metadata is stored but never used to override the stored amount without a verified event.

## 5. Idempotency

| Operation | Protection |
| --- | --- |
| Checkout creation | `Idempotency-Key` header scoped to user and endpoint. |
| Webhook processing | Provider event id deduplication. |
| Refund | Provider idempotency key derived from payment id + refund sequence. |

Replay behavior:

- Same key + same payload → original response.
- Same key + different payload → `409 IDEMPOTENCY_CONFLICT`.
- Duplicate webhook → `200` with `duplicate: true`, no state change.

## 6. Webhook verification

1. Read the **raw** request body.
2. Verify the signature with `PAYMENT_WEBHOOK_SECRET` using the provider's documented algorithm.
3. Reject invalid signatures with `401 TOKEN_INVALID`.
4. Validate the normalized event schema.
5. Check the provider event id for prior processing.
6. Apply the state change idempotently.
7. Return `200` only after persistence succeeds; otherwise return `5xx` so the provider retries.

See [Controllers](../backend/controllers.md) and [Security overview](../security/security-overview.md).

## 7. Event-to-state mapping

| Provider event | Payment status | Booking `paymentStatus` |
| --- | --- | --- |
| `payment.pending` | `PENDING` | `UNPAID` |
| `payment.succeeded` | `SUCCEEDED` | `PAID` |
| `payment.failed` | `FAILED` | `FAILED` |
| `payment.refunded` (partial) | `PARTIALLY_REFUNDED` | `PARTIAL` |
| `payment.refunded` (full) | `REFUNDED` | `REFUNDED` |

Exact provider event names are **Design Specification** placeholders; the adapter must normalize them to these domain events.

## 8. Refund rules

1. Only `MANAGER` and `ADMIN` may refund.
2. The payment must be `SUCCEEDED` or `PARTIALLY_REFUNDED`.
3. Refund amount must be > 0 and ≤ remaining refundable amount.
4. Each refund appends an entry to `payments.refunds`.
5. The provider refund id is stored in the refund entry.
6. A `payment.refunded` domain event updates the booking.

## 9. Failure handling

| Failure | Behavior |
| --- | --- |
| Provider unavailable at checkout | `503 SERVICE_UNAVAILABLE`; no payment document inserted or inserted as `FAILED` per service decision. |
| Webhook signature invalid | `401`; no state change. |
| Webhook processing error | `5xx`; provider retries; idempotency prevents duplicates. |
| Payment pending too long | Reconciliation job marks stale payments `FAILED` (planned). |
| Customer redirected via cancel URL | Payment remains `INITIATED`/`PENDING`; customer may retry checkout, subject to duplicate check. |
| Duplicate checkout request | Return the existing checkout URL when idempotency key matches. |

## 10. Reconciliation (planned)

`payment-reconciliation.job.ts` should:

1. Find payments in `INITIATED`/`PENDING` older than a configured threshold.
2. Query the provider for authoritative status.
3. Apply the same normalization used by webhooks.
4. Record an audit entry for any automated correction.
5. Avoid infinite retry loops with a bounded attempt count.

## 11. Notification triggers

| Event | Recipient (planned) |
| --- | --- |
| Checkout created | Customer, with payment instructions if non-card. |
| Payment succeeded | Customer and operations staff. |
| Payment failed | Customer, with retry link. |
| Refund issued | Customer and operations staff. |

Email provider configuration is Unknown / Unavailable.

## 12. Frontend touchpoints

| Page | Behavior |
| --- | --- |
| `/dashboard/bookings/new` | After booking creation, request checkout with a generated idempotency key. |
| Provider checkout page | External redirect. |
| `/dashboard/bookings/[id]` | Poll payment status only while non-terminal. |
| `/dashboard/payments` | List payments. |
| `/manager/payments` | Staff list and refund dialog. |

## 13. Security requirements

- Never trust a client callback as proof of payment.
- Never log provider secrets or raw sensitive payloads.
- Restrict redirect URLs to configured origins.
- Verify webhook signatures before parsing business data.
- Store provider references, not credentials.

## 14. Related documents

- [Payment API](../api/payment-api.md)
- [Booking workflow](booking-workflow.md)
- [Environment variables](../setup/environment-variables.md)
- [Schemas](../database/schemas.md)
