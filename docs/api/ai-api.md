---
title: AI API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# AI API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path and availability

```text
/api/v1/ai
```

All endpoints require a Bearer token. If the AI integration is unconfigured, they return `503 SERVICE_UNAVAILABLE` rather than falling back to fabricated answers.

## 2. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| POST | `/ai/chat` | Bearer | Answer a question using constrained context. |
| POST | `/ai/recommendations` | Bearer | Suggest packages for an event profile. |
| GET | `/ai/suggestions/:bookingId` | Owner or staff | Suggestions for an existing booking. |
| POST | `/ai/summarize-booking` | `MANAGER`, `ADMIN` | Summarize a booking for staff. |

## 3. POST `/ai/chat`

**Request body**

```json
{
  "message": "Which package is suitable for 120 wedding guests in Dhaka?",
  "conversationId": null
}
```

`conversationId` is optional; when omitted a new conversation is created. `message` length is bounded (planned 1000 characters).

**Success 200**

```json
{
  "success": true,
  "message": "Assistant response",
  "data": {
    "conversationId": "65b1f2a4c9d4e13f8a7b2c40",
    "messageId": "65b1f2a4c9d4e13f8a7b2c41",
    "answer": "The Wedding Feast package supports 50-200 guests and is available in Dhaka.",
    "suggestedPackages": [
      { "id": "65b1f2a4c9d4e13f8a7b2c11", "name": "Wedding Feast", "slug": "wedding-feast" }
    ],
    "usedContext": ["catalog.packages", "catalog.categories"],
    "createdAt": "2026-12-19T12:00:00.000Z"
  }
}
```

The server validates every `suggestedPackages` id against the current catalog before returning it.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Empty or oversized message. |
| 401 | `UNAUTHENTICATED` | Missing token. |
| 429 | `RATE_LIMITED` | AI request quota exceeded. |
| 502 | `AI_PROVIDER_ERROR` | Provider request failed. |
| 503 | `SERVICE_UNAVAILABLE` | AI integration not configured. |

## 4. POST `/ai/recommendations`

**Request body**

```json
{
  "eventType": "WEDDING",
  "guestCount": 120,
  "preferredDate": "2027-01-15",
  "city": "Dhaka",
  "budgetMinor": 20000000,
  "currency": "BDT",
  "preferences": ["buffet", "dessert"]
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Recommendations generated",
  "data": {
    "currency": "BDT",
    "items": [
      {
        "packageId": "65b1f2a4c9d4e13f8a7b2c11",
        "name": "Wedding Feast",
        "slug": "wedding-feast",
        "score": 0.91,
        "reason": "Matches guest count, city, and budget."
      }
    ],
    "generatedAt": "2026-12-19T12:00:00.000Z"
  }
}
```

`score` is a normalized 0–1 value produced by the provider and validated server-side. The final ordering is deterministic: descending `score`, then `packageId`.

**Errors:** `400 VALIDATION_ERROR`, `422 BUSINESS_RULE_VIOLATION` (inconsistent currency/budget), `429 RATE_LIMITED`, `502 AI_PROVIDER_ERROR`.

## 5. GET `/ai/suggestions/:bookingId`

**Auth:** booking owner, `MANAGER`, or `ADMIN`.

**Success 200**

```json
{
  "success": true,
  "message": "Booking suggestions",
  "data": {
    "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
    "suggestions": [
      {
        "type": "MENU",
        "text": "Add a vegetarian option for guests with dietary restrictions."
      }
    ],
    "generatedAt": "2026-12-19T12:10:00.000Z"
  }
}
```

The context is built from the booking and package only; password, token, and admin fields are excluded.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `429 RATE_LIMITED`, `502 AI_PROVIDER_ERROR`.

## 6. POST `/ai/summarize-booking`

**Auth:** `MANAGER`, `ADMIN`.

```json
{
  "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
  "includePaymentStatus": true
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Booking summary generated",
  "data": {
    "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
    "summary": "Wedding booking for 120 guests on 2027-01-15 at Grand Hall. Status PENDING; payment UNPAID.",
    "generatedAt": "2026-12-19T12:15:00.000Z"
  }
}
```

**Errors:** `400 VALIDATION_ERROR`, `403 INSUFFICIENT_PERMISSION`, `404 NOT_FOUND`, `502 AI_PROVIDER_ERROR`.

## 7. Data sent to the provider

| Allowed | Prohibited |
| --- | --- |
| Package name, summary, price, capacity, tags, availability | Password hashes, tokens, reset tokens |
| Category name | Provider API keys or webhook secrets |
| Event type, date, guest count, city | Full customer address when not needed |
| Booking status and payment status labels | Raw provider error bodies |
| Sanitized user display name | Other customers' data |

See [AI assistant feature](../features/ai-assistant.md) and [Security overview](../security/security-overview.md).

## 8. Rate limiting and cost control

- Per-user request limits apply to all AI endpoints.
- Requests time out according to `AI_TIMEOUT_MS`.
- Context size is bounded by a planned token budget.
- Responses are validated before serialization; invalid structured output returns `502 AI_PROVIDER_ERROR`.

## 9. Related documents

- [AI assistant feature](../features/ai-assistant.md)
- [Routes](../backend/routes.md)
- [Environment variables](../setup/environment-variables.md)
- [Security overview](../security/security-overview.md)
