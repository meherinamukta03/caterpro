---
title: Troubleshooting
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Troubleshooting

> **Status: Design Specification — Planned.** No running system exists yet. These are planned diagnostics for future implementation.

## 1. General approach

1. Confirm the reported behavior against the documented contract.
2. Find the `requestId` in the API response or logs.
3. Check the relevant environment variable **names** (never values) against [Environment variables](../setup/environment-variables.md).
4. Reproduce with the smallest request or test case.
5. Verify role, ownership, and resource state before changing code.
6. Update documentation if the diagnosis reveals a contract mismatch.

## 2. Startup failures

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| API exits naming an env variable | Missing required variable | Add the named variable to `api/.env`. |
| Mongo connection timeout | Wrong URI, network, or server down | Verify connectivity and `MONGODB_URI`/`MONGODB_DB_NAME`. |
| TypeScript compile errors | Strict type mismatch | Run `npm run build` in the affected project. |
| Web dev server fails on env access | Invalid/missing `NEXT_PUBLIC_*` value | Validate `web/src/config/env.ts`. |
| Port already in use | Another process on the configured port | Change `PORT` or stop the conflicting process. |

## 3. Authentication issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| `401 UNAUTHENTICATED` | Missing `Authorization` header | Frontend attaches Bearer token. |
| `401 TOKEN_EXPIRED` | Access token past `exp` | Client calls `POST /auth/refresh` once. |
| `401 TOKEN_INVALID` | Wrong issuer/audience/algorithm/signature | Compare `JWT_ISSUER`, `JWT_AUDIENCE`, `JWT_ALGORITHM`. |
| `401 TOKEN_REVOKED` | Session revoked or reuse detected | Re-login; inspect refresh token family. |
| Refresh cookie absent | Cookie blocked or wrong attributes | Check `SameSite=None`, `Secure`, and CORS credentials. |
| Login succeeds but next request 403 | Role/permission mismatch | Compare token role with [Role permissions](../security/role-permissions.md). |
| User suspended unexpectedly | Status changed by admin | Check `users.status` and audit log. |

See [JWT verification](../security/jwt-verification.md).

## 4. Authorization issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| Customer sees 403 on manager route | Expected denial | Verify role and route requirement. |
| Customer sees another user's booking as 404 | Ownership protection working | Confirm `customerId` filter in service/repository. |
| Staff cannot perform action | Missing permission constant | Check `authorize(...)` chain and matrix. |
| Role change not reflected | Old access token still in use | Sessions are revoked on role change; obtain a new token. |

## 5. Booking issues

| Symptom | Error code | Planned check |
| --- | --- | --- |
| Package unavailable | `BOOKING_CONFLICT` | Check blackout dates and existing bookings. |
| Guest count rejected | `CAPACITY_EXCEEDED` | Compare with `capacity` bounds. |
| Date rejected | `BUSINESS_RULE_VIOLATION` | Check `leadTimeHours`. |
| Transition rejected | `STATE_TRANSITION_INVALID` | Compare with [Booking workflow](../features/booking-workflow.md). |
| Duplicate booking on retry | `IDEMPOTENCY_CONFLICT` | Reuse the same key with the same payload. |
| Price seems wrong | — | Pricing is server-computed from the package; check `pricing.type`. |

## 6. Payment issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| Checkout returns 503 | Provider unconfigured/unavailable | Check provider env names and adapter health. |
| `PAYMENT_CONFLICT` | Active checkout already exists | Reuse returned checkout URL. |
| Webhook rejected with 401 | Invalid signature | Verify raw body handling and `PAYMENT_WEBHOOK_SECRET`. |
| Webhook replays repeatedly | API returning 5xx | Inspect processing logs by `requestId`. |
| Payment succeeded but booking unpaid | Event mapping or update failed | Check payment event handling and booking `paymentStatus`. |
| Refund rejected | Wrong state or amount | Verify refund rules in [Payment workflow](../features/payment-workflow.md). |

## 7. AI issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| 503 from AI endpoints | AI integration unconfigured | Check `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`. |
| 502 from AI endpoints | Provider error or invalid output | Inspect safe logs with `requestId`. |
| 429 | Rate limit reached | Back off; review per-user quota. |
| Recommendation references unknown package | Output validation should reject | Check candidate-set validation. |

## 8. Database issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| Slow catalog list | Missing index or early `$lookup` | Review [Aggregation](../database/aggregation.md) and run `explain`. |
| Duplicate email/slug | Unique index conflict | Return `CONFLICT`; do not bypass index. |
| Stale denormalized payment status | Missed domain event | Reconcile via payment service. |
| Orphaned references | Hard delete performed | Use soft delete and documented cascade rules. |

## 9. Frontend issues

| Symptom | Likely cause | Planned check |
| --- | --- | --- |
| Infinite redirect to login | Refresh cookie not sent or proxy misconfigured | Check cookie attributes and `proxy.ts`. |
| Stale list after mutation | Query not invalidated | Follow invalidation map in [State management](../frontend/state-management.md). |
| CORS error in browser | Origin not allowlisted | Update `CORS_ORIGIN`; credentials enabled. |
| Empty states not shown | Missing loading/empty/error handling | Review component contract. |
| Manager controls visible to customer | UI-only gating mismatch | Use `src/config/permissions.ts`. |

## 10. Log safety

When investigating, do **not** paste the following into issues, chat, or tickets:

- authorization headers or tokens;
- cookies;
- passwords;
- MongoDB connection strings;
- provider API keys or webhook secrets;
- full payment payloads.

Share `requestId`, status code, endpoint, role, and a sanitized description instead.

## 11. Related documents

- [Installation](../setup/installation.md)
- [Environment variables](../setup/environment-variables.md)
- [Security overview](../security/security-overview.md)
- [Testing](testing.md)
