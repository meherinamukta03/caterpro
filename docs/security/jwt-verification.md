---
title: JWT Verification
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# JWT Verification

> **Status: Design Specification — Planned.** No token verification code exists yet.

## 1. Scope

This document defines how the API validates access tokens and refresh tokens. See [Backend authentication](../backend/authentication.md) for issuance and rotation.

## 2. Access token claims (planned)

```json
{
  "sub": "65b1f2a4c9d4e13f8a7b2c10",
  "role": "CUSTOMER",
  "sid": "9f1c8e2a-4b3d-4c7e-8a1f-2d6b5c9e0a44",
  "jti": "c6d2a7b4-1e9f-4a3c-9d5b-7f0e2a1c8b34",
  "iss": "feastify-api",
  "aud": "feastify-web",
  "iat": 1766150400,
  "exp": 1766151300
}
```

| Claim | Validation |
| --- | --- |
| `sub` | Must be a valid ObjectId string and match an existing user. |
| `role` | Must be one of the defined roles; used for coarse checks only. |
| `sid` | Must be a non-empty session identifier. |
| `jti` | Must be present for uniqueness/debugging. |
| `iss` | Must equal `JWT_ISSUER`. |
| `aud` | Must equal `JWT_AUDIENCE`. |
| `iat` | Must be a finite number; not in the future beyond clock tolerance. |
| `exp` | Must be in the future. |

## 3. Verification steps

```mermaid
flowchart TD
    A[Read Authorization header] --> B{Prefix Bearer?}
    B -->|No| E1[401 UNAUTHENTICATED]
    B -->|Yes| C[Parse token structure]
    C -->|Malformed| E2[401 TOKEN_INVALID]
    C --> D[Select expected algorithm and key]
    D -->|Unexpected alg| E2
    D --> F[Verify signature]
    F -->|Fails| E2
    F --> G[Validate iss aud iat exp]
    G -->|Fails| E3[401 TOKEN_EXPIRED or TOKEN_INVALID]
    G --> H[Validate required claims]
    H -->|Fails| E2
    H --> I[Load user and session state]
    I -->|User missing/suspended| E4[403 or 401]
    I --> J[Attach req.user]
```

## 4. Algorithm rules

1. Use the configured library's verify function with an explicit algorithm allowlist.
2. Never accept `alg: none`.
3. Never derive the verification algorithm from the token header alone.
4. Use separate configuration for access and refresh secrets where applicable.
5. Validate issuer and audience explicitly; do not rely on signature verification alone.

## 5. Failure mapping

| Condition | Status | Code |
| --- | --- | --- |
| Missing header | 401 | `UNAUTHENTICATED` |
| Not `Bearer <token>` | 401 | `UNAUTHENTICATED` |
| Not three JWT segments | 401 | `TOKEN_INVALID` |
| Invalid signature | 401 | `TOKEN_INVALID` |
| Unexpected algorithm | 401 | `TOKEN_INVALID` |
| Wrong issuer/audience | 401 | `TOKEN_INVALID` |
| `exp` in past | 401 | `TOKEN_EXPIRED` |
| Missing required claim | 401 | `TOKEN_INVALID` |
| User not found or soft-deleted | 401 | `TOKEN_INVALID` |
| User suspended | 403 | `ACCOUNT_SUSPENDED` |
| Session revoked | 401 | `TOKEN_REVOKED` |

## 6. Refresh token verification

1. Read the refresh cookie.
2. Hash the presented value with SHA-256.
3. Look up `refresh_tokens.tokenHash`.
4. If absent → `401 TOKEN_INVALID`.
5. If `expiresAt < now` → `401 TOKEN_EXPIRED`.
6. If `revokedAt` is set → `401 TOKEN_REVOKED` and revoke the `familyId`.
7. Verify the referenced user is active.
8. Rotate: mark old record revoked with `replacedBy`, insert a new record in the same family.
9. Issue a new access token and set a new refresh cookie.

Refresh tokens are opaque; JWT claim validation does not apply to them.

## 7. Revocation checks

Access tokens are short-lived. The API checks:

- user `status` and `deletedAt` on each request;
- session `revokedAt` by `sid` where the design requires immediate invalidation;
- role changes that occurred after token issuance (sensitive operations re-read the current role).

Immediate per-request session lookups add a database read; a cached revocation list may be introduced later. This is a **Design Decision pending**.

## 8. Pseudocode (planned)

```ts
function verifyAccessToken(header: string | undefined): Principal {
  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHENTICATED');
  }

  const token = header.slice(7).trim();

  const payload = jwt.verify(token, config.jwtAccessSecret, {
    algorithms: [config.jwtAlgorithm],
    issuer: config.jwtIssuer,
    audience: config.jwtAudience,
  });

  assertRequiredClaims(payload);

  const user = await users.findById(payload.sub).select('-passwordHash');
  if (!user || user.deletedAt) throw new AppError(401, 'TOKEN_INVALID');
  if (user.status !== 'ACTIVE') throw new AppError(403, 'ACCOUNT_SUSPENDED');

  await assertSessionActive(payload.sid);

  return { id: user.id, role: user.role, sessionId: payload.sid };
}
```

This is illustrative pseudocode, not existing source.

## 9. Frontend handling

- Attach the access token to protected requests.
- On `401 TOKEN_EXPIRED`, call `POST /auth/refresh` once and replay.
- On other 401 codes, clear session and redirect to login.
- Never parse the token to make security decisions in the UI; use it only for coarse display where needed.

See [Frontend authentication](../frontend/authentication.md).

## 10. Testing expectations

- valid token accepted;
- expired token returns `TOKEN_EXPIRED`;
- tampered signature returns `TOKEN_INVALID`;
- wrong issuer/audience rejected;
- `alg: none` rejected;
- missing claim rejected;
- suspended user rejected;
- revoked session rejected;
- refresh reuse revokes family.

## 11. Related documents

- [Backend authentication](../backend/authentication.md)
- [Middleware](../backend/middleware.md)
- [Security overview](security-overview.md)
- [Environment variables](../setup/environment-variables.md)
