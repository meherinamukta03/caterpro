---
title: Frontend API Integration
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend API Integration

> **Status: Design Specification — Planned.** The HTTP client and types do not exist yet.

## 1. Integration model

The browser talks to the Express API directly over HTTPS using a typed client in `web/src/lib/api-client.ts`.

```mermaid
flowchart LR
    Page[Page or container] --> Hook[Domain hook]
    Hook --> Query[TanStack Query]
    Query --> Client[api-client]
    Client --> Http[fetch wrapper]
    Http --> API[api - /api/v1]
    Client --> Store[auth-store for access token]
```

## 2. Base URL and environment

| Variable | Used by | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Browser code | Full API origin including `/api/v1`. |
| `API_BASE_URL` | Server code only | Server-side fetches for public data. |

Both are names only; values are environment-specific. See [Environment variables](../setup/environment-variables.md).

## 3. Request conventions

| Concern | Rule |
| --- | --- |
| Method | REST verbs: GET, POST, PATCH, DELETE. |
| Body | JSON, except package image upload (`multipart/form-data`). |
| Headers | `Content-Type: application/json`, `Accept: application/json`. |
| Auth | `Authorization: Bearer <accessToken>` for protected calls. |
| Credentials | `credentials: 'include'` so the refresh cookie is sent cross-origin. |
| Idempotency | `Idempotency-Key` header on booking and checkout creation. |
| Abort | Pass `AbortSignal` from TanStack Query to `fetch`. |
| Timeout | Planned 10 s default, 30 s for uploads and AI requests. |

## 4. Response handling

All endpoints use the envelope in [API overview](../api/api-overview.md). The client unwraps `data` and exposes `meta` separately.

```ts
// Planned shape — web/src/types/api.ts
export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
  requestId: string;
};
```

## 5. Illustrative client implementation

The following is a **design sketch**, not existing code.

```ts
// web/src/lib/api-client.ts — planned sketch
import { getAccessToken, clearSession, refreshSession } from '@/store/auth-store';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiSuccess<T>> {
  // Planned behavior:
  // 1. Build URL from NEXT_PUBLIC_API_BASE_URL + path.
  // 2. Attach access token when auth !== false.
  // 3. Send credentials: 'include'.
  // 4. On 401, call POST /auth/refresh once and retry.
  // 5. On failure, normalize to a typed ApiError.
  // 6. Unwrap the success envelope and return data + meta.
  throw new Error('Planned: not implemented');
}
```

## 6. Error mapping

| HTTP status | Error code example | UI behavior |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Show field-level messages from `error.details`. |
| 401 | `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` | Silent refresh once; then redirect to login. |
| 403 | `FORBIDDEN`, `INSUFFICIENT_PERMISSION` | Render an access-denied state; do not retry. |
| 404 | `NOT_FOUND` | Render not-found or inline empty state. |
| 409 | `BOOKING_CONFLICT`, `STATE_TRANSITION_INVALID` | Show conflict message with guidance. |
| 422 | `BUSINESS_RULE_VIOLATION` | Explain the rule, e.g. lead time or capacity. |
| 429 | `RATE_LIMITED` | Show retry-after guidance; back off. |
| 5xx | `INTERNAL_ERROR` | Generic message with `requestId` for support. |

Never display raw stack traces or provider error bodies to users.

## 7. Retry policy

| Request type | Retry |
| --- | --- |
| Idempotent GET | Up to 2 retries with exponential backoff on network errors and 5xx. |
| POST/PATCH/DELETE without idempotency key | No automatic retry. |
| Booking/create checkout with idempotency key | Retry with the same key after network failure. |
| 401 | One refresh + one replay. |
| 403, 404, 409, 422, 429 | No retry. |

## 8. Pagination handling

List pages read `page` and `limit` from the URL and pass them to the API. The `Pagination` component consumes `meta`:

```ts
// Planned meta shape
type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};
```

## 9. File upload

Planned flow for `POST /api/v1/packages/:id/images`:

1. Validate file type and size on the client before upload.
2. Build `FormData` with field name `image`.
3. Do not set `Content-Type` manually; the browser sets the boundary.
4. Show progress and disable duplicate submission.
5. Invalidate package detail and list queries on success.

## 10. Server-side public fetches

Public catalog data may be fetched during server rendering using `API_BASE_URL`. Server fetches must:

- never include user tokens;
- use a short timeout;
- handle API errors by rendering a fallback rather than throwing an unhandled exception.

## 11. Security rules

1. Never place API keys, JWT secrets, or provider secrets in `NEXT_PUBLIC_*` variables.
2. Never log request or response bodies for authentication and payment endpoints.
3. Sanitize any API-provided URL before rendering it as a link or image source.
4. Treat all API strings as untrusted text; React escaping is required, `dangerouslySetInnerHTML` is prohibited.

## 12. Related documents

- [API overview](../api/api-overview.md)
- [State management](state-management.md)
- [Frontend authentication](authentication.md)
- [System architecture](../system-architecture.md)
