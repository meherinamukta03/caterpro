---
title: Backend Authentication
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Authentication

> **Status: Design Specification — Planned.** No authentication code exists yet.

## 1. Model

Authentication uses a JWT access token plus an opaque, rotating refresh token stored as a hash in MongoDB.

| Artifact | Format | Storage | Lifetime (planned) |
| --- | --- | --- | --- |
| Access token | Signed JWT (HS256 or RS256, decision pending) | Client memory | 15 minutes |
| Refresh token | High-entropy random string | Client: httpOnly cookie; server: SHA-256 hash in `refresh_tokens` | 7 days |
| Password hash | bcrypt with planned cost 12 | `users.passwordHash` | Until changed |
| Reset token | Random token, hashed at rest | Dedicated field/collection, TTL | 15–30 minutes |
| Email verification token | Random token, hashed at rest | Dedicated field/collection, TTL | 24 hours |

Algorithm choice (HS256 vs RS256) is a **Design Decision pending**; token validation rules in [JWT verification](../security/jwt-verification.md) apply to either.

## 2. Access token claims (planned)

```json
{
  "sub": "<userId>",
  "role": "CUSTOMER",
  "sid": "<sessionId>",
  "jti": "<tokenId>",
  "iss": "feastify-api",
  "aud": "feastify-web",
  "iat": 1766150400,
  "exp": 1766151300
}
```

- `sub` is the user id; never an email address.
- `role` is a convenience claim for UI gating; the API re-checks the current role for sensitive operations.
- `sid` links the token to a refresh session for revocation.
- `jti` uniquely identifies the token.

## 3. Login sequence

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth controller
    participant S as Auth service
    participant D as MongoDB
    participant U as Password utility

    C->>A: POST /auth/login { email, password }
    A->>S: login(input)
    S->>D: Find user by normalized email
    D-->>S: User document
    S->>U: compare(password, passwordHash)
    U-->>S: valid / invalid
    alt valid and ACTIVE
        S->>D: Insert refresh_tokens record with hashed token
        S-->>A: accessToken + refreshToken + user summary
        A-->>C: 200 + Set-Cookie httpOnly refresh token
    else invalid or suspended
        S-->>A: AppError 401 or 403
        A-->>C: Standard error envelope
    end
```

## 4. Refresh rotation

```mermaid
flowchart TD
    A[Receive refresh token] --> B[Hash token]
    B --> C[Find session by hash]
    C -->|Not found| Z[401 TOKEN_INVALID]
    C -->|Expired| Z
    C -->|Revoked| Y[401 TOKEN_REVOKED - revoke family]
    C -->|Active| D[Mark old session revoked with replacedBy]
    D --> E[Insert new session record]
    E --> F[Issue new access token]
    F --> G[Set new refresh cookie]
```

Reuse detection:

- A revoked token presented again indicates possible theft.
- Revoke the entire token family for that user and require re-login.
- Emit an audit entry `auth.refresh.reuse_detected`.

## 5. Cookie attributes (planned)

```http
Set-Cookie: refresh_token=<value>; HttpOnly; Secure; SameSite=None; Path=/api/v1/auth; Max-Age=<configured>
```

- `HttpOnly` prevents JavaScript access.
- `Secure` is required in production; development may relax this only when explicitly configured.
- `SameSite=None` supports a separate frontend origin; CORS must use an explicit allowlist with credentials.
- Cookie name is an implementation detail; the API contract describes behavior, not the exact name.

## 6. Password flows

| Flow | Endpoint | Rules |
| --- | --- | --- |
| Change password | `PATCH /auth/change-password` | Requires current password; rehash; optionally revoke other sessions. |
| Forgot password | `POST /auth/forgot-password` | Neutral response; single-use token with TTL. |
| Reset password | `POST /auth/reset-password` | Validate token hash and TTL; rehash; revoke all refresh sessions. |
| Verify email | `POST /auth/verify-email` | Single-use token; set `emailVerifiedAt`. |

Passwords are never logged, returned, or included in error messages.

## 7. Session invalidation triggers

| Trigger | Action |
| --- | --- |
| Logout | Revoke current session. |
| Password reset/change | Revoke all sessions. |
| Role change | Revoke all sessions; new token reflects new role. |
| Account suspension | Revoke all sessions. |
| Refresh reuse detected | Revoke token family. |
| Soft delete | Revoke all sessions. |

## 8. Registration

- Self-registration creates `CUSTOMER` only.
- Email is normalized to lowercase and unique.
- Manager/admin accounts are provisioned by an out-of-band process that is **Unknown / Unavailable**.
- The API must not accept a role field on registration.

## 9. Configuration variables

Names only; no values are documented.

| Variable | Purpose |
| --- | --- |
| `JWT_ACCESS_SECRET` | Signing key for access tokens. |
| `JWT_REFRESH_SECRET` | Separate signing/derivation key where applicable. |
| `JWT_ACCESS_TTL` | Access token lifetime. |
| `JWT_REFRESH_TTL` | Refresh token lifetime. |
| `JWT_ISSUER` | Expected `iss` claim. |
| `JWT_AUDIENCE` | Expected `aud` claim. |
| `BCRYPT_ROUNDS` | Password hashing cost. |

See [Environment variables](../setup/environment-variables.md).

## 10. Security requirements

1. Never store plaintext passwords or refresh tokens.
2. Use constant-time comparison where the crypto library provides it.
3. Reject tokens with unexpected algorithm headers.
4. Validate issuer, audience, and expiry on every request.
5. Do not use email or role alone as the session identity.
6. Apply rate limits to all credential endpoints.
7. Log authentication failures without recording passwords or tokens.

## 11. Related documents

- [Authentication API](../api/authentication-api.md)
- [JWT verification](../security/jwt-verification.md)
- [Frontend authentication](../frontend/authentication.md)
- [Middleware](middleware.md)
- [Schemas](../database/schemas.md)
