---
title: Frontend Authentication
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend Authentication

> **Status: Design Specification — Planned.** No login flow exists yet.

## 1. Goals

- Authenticate users without exposing tokens to JavaScript-readable storage.
- Keep protected routes usable across page reloads.
- Enforce role-based UI access while relying on the API for authoritative authorization.

## 2. Token handling strategy

| Item | Storage | Lifetime (planned) | Readable by JS |
| --- | --- | --- | --- |
| Access token | In-memory Zustand/React state | 15 minutes | Yes, in memory only |
| Refresh token | httpOnly, Secure, `SameSite=None` cookie on API origin | 7 days | No |
| Current user summary | In-memory auth store | Session | Yes |

Rationale: XSS can read memory, but cannot persistently steal a token from an httpOnly cookie; short access-token lifetime limits the impact. See [JWT verification](../security/jwt-verification.md).

## 3. Login flow

```mermaid
sequenceDiagram
    participant U as User
    participant P as /login page
    participant C as api-client
    participant A as API /auth/login
    participant S as auth-store
    participant R as Router

    U->>P: Enter email and password
    P->>C: login(email, password)
    C->>A: POST /auth/login with credentials
    A-->>C: accessToken + user + Set-Cookie refresh token
    C->>S: setSession(accessToken, user)
    S-->>P: status = authenticated
    P->>R: Redirect to next safe path or /dashboard
```

## 4. Silent refresh flow

```mermaid
sequenceDiagram
    participant C as api-client
    participant A as API /auth/refresh
    participant S as auth-store

    C->>A: POST /auth/refresh with cookie
    alt refresh succeeds
        A-->>C: New accessToken + user
        C->>S: setSession(...)
        C->>A: Replay original request with new token
    else refresh fails
        A-->>C: 401 TOKEN_INVALID
        C->>S: clearSession()
        C->>C: Redirect to /login?next=...
    end
```

Rules:

- Refresh is attempted **once** per failed request.
- Concurrent 401s share a single in-flight refresh promise.
- A failed refresh clears client state; the cookie is revoked by the API.
- Refresh must not run on public endpoints.

## 5. Route gating

Planned gating lives in `web/src/proxy.ts` on Next.js 16.

```ts
// Planned sketch — web/src/proxy.ts
const protectedPrefixes = ['/dashboard', '/manager'];

export function proxy(request: Request) {
  // 1. Skip public routes and static assets.
  // 2. Check for refresh cookie presence.
  // 3. Redirect to /login?next=<path> when absent.
  // 4. Coarsely check role for /manager routes.
  // 5. Forward the request; API performs the final check.
}
```

The proxy is a navigation convenience, not a security boundary. Clients can call the API directly, so every protected endpoint must enforce auth and permissions server-side. See [Backend middleware](../backend/middleware.md).

## 6. Role-based UI gating

| UI area | Required role |
| --- | --- |
| `/dashboard` | Any authenticated user |
| `/manager` | `MANAGER` or `ADMIN` |
| Manager package/category editing | `MANAGER` or `ADMIN` |
| Refund action | `MANAGER` or `ADMIN` |
| User administration (planned, path unconfirmed) | `ADMIN` |

Client checks use `src/config/permissions.ts` and must mirror [Role permissions](../security/role-permissions.md).

## 7. Login and registration forms

- Use React Hook Form with Zod schemas matching [Authentication API](../api/authentication-api.md).
- Disable submission while a request is in flight.
- Show field-level errors from `error.details` when available.
- Never echo the password back to the UI or log it.
- Registration creates a `CUSTOMER`; manager/admin accounts are provisioned out of band (process Unknown / Unavailable).

## 8. Password recovery

| Page | API call |
| --- | --- |
| `/forgot-password` | `POST /api/v1/auth/forgot-password` |
| `/reset-password` | `POST /api/v1/auth/reset-password` with token from the email link |

The UI should show the same neutral success message whether or not the email exists, to avoid account enumeration. See [Authentication API](../api/authentication-api.md).

## 9. Logout

1. Call `POST /api/v1/auth/logout`.
2. Clear the auth store and any booking draft.
3. Clear TanStack Query cache entries for authenticated data.
4. Redirect to `/`.

Even if the API call fails, client state must be cleared.

## 10. Session expiry messaging

- Before token expiry: optionally refresh in the background.
- On expiry during a mutation: preserve form data, refresh, and replay when safe.
- On hard failure: show a session-expired notice with a login link and return path.

## 11. Testing expectations

Planned frontend auth tests:

- successful login stores token in memory and redirects;
- invalid credentials show field/global error;
- 401 triggers one refresh and replays the request;
- repeated 401 clears the session;
- direct navigation to `/manager` as `CUSTOMER` is blocked by UI gating;
- logout clears cache and state.

## 12. Related documents

- [Backend authentication](../backend/authentication.md)
- [JWT verification](../security/jwt-verification.md)
- [Role permissions](../security/role-permissions.md)
- [Routing](routing.md)
- [State management](state-management.md)
