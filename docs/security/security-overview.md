---
title: Security Overview
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Security Overview

> **Status: Design Specification — Planned.** No security controls exist yet.

## 1. Security principles

1. Never trust client input, including role, price, payment status, and booking status.
2. Enforce authorization on every protected API request.
3. Keep secrets out of source control, client bundles, and logs.
4. Validate at the boundary and re-check domain invariants in services.
5. Make security failures observable via structured audit events.
6. Prefer short-lived credentials and explicit revocation paths.

## 2. Trust boundaries

```mermaid
flowchart LR
    Browser[Untrusted browser] -->|HTTPS| Proxy[TLS / reverse proxy]
    Proxy --> Web[Next.js web]
    Proxy --> API[Express API]
    API --> DB[(MongoDB)]
    API --> Payment[Payment provider]
    API --> AI[AI provider]
```

- The browser is untrusted even when it appears authenticated.
- The web application is not trusted to make authorization decisions.
- Provider webhooks are trusted only after signature verification.

## 3. Control inventory

| Area | Planned control | Document |
| --- | --- | --- |
| Authentication | JWT access + rotating refresh token | [JWT verification](jwt-verification.md) |
| Authorization | Role/permission matrix + ownership checks | [Role permissions](role-permissions.md) |
| Validation | Zod schemas for params/query/body | [Middleware](../backend/middleware.md) |
| Transport | HTTPS everywhere outside local development | [Deployment](../setup/deployment.md) |
| Headers | Helmet-style security headers | [Backend architecture](../backend/architecture.md) |
| CORS | Explicit origin allowlist with credentials | [Backend middleware](../backend/middleware.md) |
| Rate limiting | IP/user limits on auth, AI, checkout | [Backend middleware](../backend/middleware.md) |
| Password storage | bcrypt hashes; no plaintext | [Backend authentication](../backend/authentication.md) |
| Webhooks | Signature verification and event deduplication | [Payment workflow](../features/payment-workflow.md) |
| Uploads | MIME/size validation, server-generated storage names | [Package API](../api/package-api.md) |
| Audit | `audit_logs` for staff/security actions | [Collections](../database/collections.md) |
| Logging | Structured logs with `requestId`, no secrets | [Troubleshooting](../development/troubleshooting.md) |

## 4. OWASP Top 10 mapping (planned)

| Category | Mitigation |
| --- | --- |
| Broken access control | Central `authorize` middleware, ownership checks in services, permission tests. |
| Cryptographic failures | bcrypt password hashes, signed JWTs, hashed refresh tokens, HTTPS. |
| Injection | Mongoose query builders; no string-concatenated queries; Zod input validation. |
| Insecure design | Documented state machines for booking and payment. |
| Security misconfiguration | Validated env at startup, security headers, no debug endpoints in production. |
| Vulnerable components | Dependency updates and scanning planned; no tooling configured yet. |
| Identification/authentication failures | Rate limits, refresh rotation, reuse detection, session revocation. |
| Software/data integrity | Signed webhooks, idempotency keys, append-only timeline/audit logs. |
| Logging failures | Correlation ids, audit logs, no secrets in logs. |
| SSRF | Redirect URLs and image URLs validated against allowlists; no arbitrary fetch of user URLs. |

## 5. Data protection

| Data | Protection |
| --- | --- |
| Passwords | bcrypt hash with planned cost 12; `select: false`. |
| Refresh tokens | SHA-256 hash at rest; httpOnly cookie in browser. |
| Reset/verification tokens | Hashed at rest; single use; TTL. |
| Payment data | Provider handles card details; Feastify stores references and amounts only. |
| AI context | Allowlisted projections; no secrets or unrelated user data. |
| Personal data | Ownership checks; staff access limited to business need. |
| Audit logs | Append-only; no secret values in `changes`. |

**Card data rule:** Feastify must never accept, store, or log raw card numbers, CVV, or full bank credentials. Checkout is provider-hosted.

## 6. Secret management

- Environment variables only; names documented in [Environment variables](../setup/environment-variables.md).
- `.env` files are ignored; `.env.example` contains names without values.
- Separate secrets per environment.
- Rotate `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PAYMENT_WEBHOOK_SECRET`, and `AI_API_KEY` on suspected exposure.
- Never include secret values in documentation, tests, screenshots, or error messages.

## 7. Security headers (planned)

| Header | Intent |
| --- | --- |
| `Content-Security-Policy` | Restrict script/style sources; block inline scripts where practical. |
| `X-Content-Type-Options: nosniff` | Prevent MIME sniffing. |
| `X-Frame-Options: DENY` | Clickjacking protection. |
| `Referrer-Policy` | Limit referrer leakage. |
| `Strict-Transport-Security` | Enforce HTTPS in production. |
| `Permissions-Policy` | Disable unused browser features. |

Exact values depend on the hosting platform and must be confirmed.

## 8. Logging and monitoring

Log:

- authentication success/failure with `requestId` and user id when known;
- permission denials;
- state transitions and refund actions;
- webhook signature failures;
- rate-limit triggers.

Never log:

- passwords, tokens, cookie values, or authorization headers;
- provider secrets or raw webhook secrets;
- full card/bank data;
- full request bodies for auth/payment/AI endpoints.

## 9. Incident response (planned)

| Event | Immediate action |
| --- | --- |
| Secret exposed | Rotate immediately; invalidate affected sessions; review logs. |
| Refresh reuse detected | Revoke token family; require re-login; create audit entry. |
| Webhook signature failures spike | Verify provider secret and clock; pause automated state changes if needed. |
| Unauthorized data access | Revoke sessions, preserve audit logs, assess scope. |

Ownership and escalation contacts are **Unknown / Unavailable**.

## 10. Pre-launch checklist

- [ ] HTTPS enforced on all environments.
- [ ] CORS allowlist configured with explicit origins.
- [ ] All required env variables present and validated.
- [ ] Default credentials absent.
- [ ] Security headers verified in browser.
- [ ] Role matrix tested for every endpoint.
- [ ] Webhook signature verification tested with malformed payloads.
- [ ] No secrets present in repository or documentation.
- [ ] Audit logging verified for staff actions.

## 11. Related documents

- [JWT verification](jwt-verification.md)
- [Role permissions](role-permissions.md)
- [Backend authentication](../backend/authentication.md)
- [API overview](../api/api-overview.md)
