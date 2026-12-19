---
title: Backend Controllers
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Controllers

> **Status: Design Specification — Planned.** No controllers exist yet.

## 1. Responsibility

Controllers are the HTTP adaptation layer. They:

1. Read validated params, query, body, and the authenticated principal from `req`.
2. Call exactly one service operation where possible.
3. Map the service result to the standard success envelope.
4. Set the correct HTTP status code.
5. Forward errors with `next(error)` for centralized handling.

Controllers must not:

- query MongoDB or import a model;
- implement business rules;
- sign tokens or verify webhook signatures;
- format domain error messages beyond adding context;
- return raw service objects that include sensitive fields.

## 2. Status code policy

| Outcome | Status |
| --- | --- |
| Successful read | 200 |
| Successful create | 201 |
| Successful update | 200 |
| Successful delete or state transition | 200 |
| Accepted asynchronous operation | 202 |
| Validation failure | 400 or 422 per contract |
| Unauthenticated | 401 |
| Forbidden | 403 |
| Not found | 404 |
| Conflict / duplicate | 409 |
| Rate limited | 429 |
| Unexpected failure | 500 |

## 3. Controller template (planned)

```ts
// api/src/modules/booking/booking.controller.ts — planned sketch
import { asyncHandler } from '@/common/utils/async-handler';
import { sendSuccess } from '@/common/responses/success';
import { bookingService } from './booking.service';

export const createBooking = asyncHandler(async (req, res) => {
  // req.body has already been parsed by booking.validator.ts
  // req.user is set by authenticate middleware
  const result = await bookingService.create(req.user!.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Booking created',
    data: result,
  });
});
```

`asyncHandler` wraps rejected promises and forwards them to `next`, avoiding unhandled rejections.

## 4. Request data contract

The `express.d.ts` augmentation is planned to provide:

```ts
declare global {
  namespace Express {
    interface Request {
      requestId: string;
      user?: {
        id: string;
        role: UserRole;
        sessionId: string;
      };
      validated?: {
        params?: unknown;
        query?: unknown;
        body?: unknown;
      };
    }
  }
}
```

Controllers read `req.validated` rather than raw input when a validator is attached. Raw `req.body` is used only after validation succeeds.

## 5. Response helper usage

```ts
// Planned shape — api/src/common/responses/success.ts
type SuccessOptions<T> = {
  statusCode?: number;
  message: string;
  data: T;
  meta?: PaginationMeta;
};
```

Every response therefore matches:

```json
{
  "success": true,
  "message": "Booking created",
  "data": {},
  "meta": {}
}
```

Exact examples are in [API overview](../api/api-overview.md).

## 6. Error forwarding

```ts
// Planned pattern
if (!booking) {
  throw new AppError({
    statusCode: 404,
    code: 'NOT_FOUND',
    message: 'Booking not found',
    isOperational: true,
  });
}
```

Services throw; controllers do not catch operational errors. Unexpected errors are caught by `errorHandler` and logged with `requestId`.

## 7. Controller inventory by module

| Module | Controller responsibilities |
| --- | --- |
| `auth` | Map credential and token operations; set refresh cookie (`HttpOnly`, `Secure`, `SameSite=None`); clear it on logout. |
| `user` | Map profile reads/updates and admin user management; strip sensitive fields. |
| `category` | Map CRUD and active toggle results. |
| `package` | Map catalog responses, image upload result, and availability updates. |
| `booking` | Map lifecycle operations; forward ownership and transition errors. |
| `payment` | Map checkout, reads, refund, and webhook acknowledgement. |
| `manager` | Map dashboard and report read models. |
| `ai` | Map chat/recommendation/summary responses and disabled-feature errors. |

## 8. Sensitive data rules

Controllers must never place the following in a response:

- `passwordHash`, reset tokens, verification tokens;
- refresh token values or session identifiers;
- provider API keys or webhook secrets;
- raw provider error bodies;
- internal stack traces or database error text.

## 9. Webhook controller special case

The payment webhook controller:

1. Reads the raw request body **before** JSON parsing for signature verification.
2. Verifies the signature in `webhook.verifier.ts`.
3. Passes the verified event to the payment service.
4. Returns `2xx` only after idempotent processing succeeds.
5. Returns `4xx` for invalid signatures and `5xx` for retryable processing failures.

See [Payment API](../api/payment-api.md).

## 10. Testing expectations

Planned controller tests verify:

- correct status code and envelope for each outcome;
- `next(error)` called for service failures;
- no sensitive fields in responses;
- cookie attributes on login and logout;
- raw-body availability for webhook verification.

## 11. Related documents

- [Folder structure](folder-structure.md)
- [Services](services.md)
- [Middleware](middleware.md)
- [API overview](../api/api-overview.md)
