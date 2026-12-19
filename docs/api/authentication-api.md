---
title: Authentication API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Authentication API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path and shared shapes

```text
/api/v1/auth
```

`UserSummary` used in responses:

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c10",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "emailVerifiedAt": null
}
```

`AuthSession` used by login/refresh:

```json
{
  "accessToken": "<signed-jwt>",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {}
}
```

The refresh token is delivered via `Set-Cookie` and is never present in a JSON body. See [Backend authentication](../backend/authentication.md).

## 2. Endpoint summary

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a `CUSTOMER` account. |
| POST | `/auth/login` | Public | Authenticate and issue tokens. |
| POST | `/auth/refresh` | Cookie | Rotate refresh session and issue access token. |
| POST | `/auth/logout` | Cookie | Revoke current refresh session. |
| GET | `/auth/me` | Bearer | Get authenticated user summary. |
| POST | `/auth/forgot-password` | Public | Request password reset email. |
| POST | `/auth/reset-password` | Token in body | Set a new password. |
| PATCH | `/auth/change-password` | Bearer | Change own password. |
| POST | `/auth/verify-email` | Token in body | Confirm email address. |

## 3. POST `/auth/register`

**Purpose:** create a new customer account. The role is always `CUSTOMER`.

**Request body**

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `name` | string | Yes | 2–80 characters. |
| `email` | string | Yes | Valid email, normalized to lowercase. |
| `password` | string | Yes | Minimum 10 characters; at least one letter and one number. |
| `phone` | string | No | E.164-style string. |
| `acceptTerms` | boolean | Yes | Must be `true`. |

```json
{
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "password": "<client-submitted-password>",
  "phone": "+8801712345678",
  "acceptTerms": true
}
```

**Success 201**

```json
{
  "success": true,
  "message": "Account created",
  "data": {
    "user": {
      "id": "65b1f2a4c9d4e13f8a7b2c10",
      "name": "Ayesha Rahman",
      "email": "ayesha@example.com",
      "role": "CUSTOMER",
      "status": "ACTIVE",
      "emailVerifiedAt": null
    }
  }
}
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid fields or `acceptTerms` false. |
| 409 | `CONFLICT` | Email already registered. |
| 429 | `RATE_LIMITED` | Too many registration attempts. |

## 4. POST `/auth/login`

**Request body**

```json
{
  "email": "ayesha@example.com",
  "password": "<client-submitted-password>"
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "<signed-jwt>",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "65b1f2a4c9d4e13f8a7b2c10",
      "name": "Ayesha Rahman",
      "email": "ayesha@example.com",
      "role": "CUSTOMER",
      "status": "ACTIVE",
      "emailVerifiedAt": null
    }
  }
}
```

**Set-Cookie (planned)**

```http
Set-Cookie: refresh_token=<value>; HttpOnly; Secure; SameSite=None; Path=/api/v1/auth; Max-Age=<configured>
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Missing/invalid body. |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password. Neutral message for both. |
| 403 | `ACCOUNT_SUSPENDED` | User status is `SUSPENDED` or soft-deleted. |
| 429 | `RATE_LIMITED` | Too many failed attempts. |

## 5. POST `/auth/refresh`

**Purpose:** rotate the refresh token and issue a new access token.

**Request:** no JSON body; refresh cookie required.

**Success 200**

```json
{
  "success": true,
  "message": "Session refreshed",
  "data": {
    "accessToken": "<new-signed-jwt>",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {}
  }
}
```

A new `Set-Cookie` header replaces the previous refresh token.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No refresh cookie. |
| 401 | `TOKEN_INVALID` | Unknown or malformed token. |
| 401 | `TOKEN_EXPIRED` | Refresh token beyond TTL. |
| 401 | `TOKEN_REVOKED` | Reuse detected; session family revoked. |

## 6. POST `/auth/logout`

**Request:** refresh cookie required.

**Success 200**

```json
{
  "success": true,
  "message": "Logged out",
  "data": null
}
```

The response clears the refresh cookie and revokes the session hash in MongoDB. Logout is idempotent: a missing or already revoked cookie still returns success.

## 7. GET `/auth/me`

**Auth:** Bearer.

**Success 200**

```json
{
  "success": true,
  "message": "Current user",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com",
    "role": "CUSTOMER",
    "status": "ACTIVE",
    "emailVerifiedAt": null
  }
}
```

**Errors:** `401 UNAUTHENTICATED`, `401 TOKEN_EXPIRED`, `401 TOKEN_INVALID`.

## 8. POST `/auth/forgot-password`

**Request body**

```json
{ "email": "ayesha@example.com" }
```

**Success 200 (neutral)**

```json
{
  "success": true,
  "message": "If the account exists, a reset link has been sent",
  "data": null
}
```

The same response is used for unknown emails to prevent account enumeration. The reset token is single-use with a planned TTL of 15–30 minutes.

**Errors:** `400 VALIDATION_ERROR`, `429 RATE_LIMITED`.

## 9. POST `/auth/reset-password`

**Request body**

```json
{
  "token": "<reset-token-from-email>",
  "password": "<new-password>"
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Password reset successful",
  "data": null
}
```

All refresh sessions for the user are revoked.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Weak password or malformed token. |
| 401 | `TOKEN_INVALID` | Unknown, used, or expired reset token. |

## 10. PATCH `/auth/change-password`

**Auth:** Bearer.

**Request body**

```json
{
  "currentPassword": "<current-password>",
  "newPassword": "<new-password>"
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Password changed",
  "data": null
}
```

**Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` (wrong current password), `401 UNAUTHENTICATED`.

## 11. POST `/auth/verify-email`

**Request body**

```json
{ "token": "<verification-token-from-email>" }
```

**Success 200**

```json
{
  "success": true,
  "message": "Email verified",
  "data": { "emailVerifiedAt": "2026-12-19T11:05:00.000Z" }
}
```

**Errors:** `400 VALIDATION_ERROR`, `401 TOKEN_INVALID`.

## 12. Security notes

- Do not log request bodies for any endpoint in this document.
- Do not differentiate "unknown email" from "known email" in forgot-password responses.
- Registration must ignore a client-supplied `role`.
- All password and token fields are write-only.

See [Security overview](../security/security-overview.md).

## 13. Related documents

- [API overview](api-overview.md)
- [Backend authentication](../backend/authentication.md)
- [Frontend authentication](../frontend/authentication.md)
- [User API](user-api.md)
