---
title: Testing Strategy
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Testing Strategy

> **Status: Design Specification — Planned.** No test suites or test configuration exist yet.

## 1. Test pyramid

| Level | Tooling (planned) | Scope |
| --- | --- | --- |
| Unit | Vitest | Services, utilities, validators, formatters. |
| Component | Vitest + Testing Library | React components and form behavior. |
| Integration | Vitest + Supertest | Express routes with an isolated test database. |
| End-to-end | Playwright | Login, catalog, booking, payment, manager flows. |
| Contract | OpenAPI validation (planned) | Verify implementation against `api/openapi.yaml`. |

## 2. Test environment principles

1. Use a dedicated MongoDB database for tests; never point tests at development or production data.
2. Use environment variables with test-specific names; no real secrets.
3. Reset collections between tests or per suite.
4. Stub external providers (payment, AI, email) behind the adapter interfaces.
5. Never call real provider APIs from automated tests.
6. Tests must not depend on execution order.

## 3. Backend unit tests

| Target | Required cases |
| --- | --- |
| Booking service | Every valid/invalid transition, capacity, lead time, blackout dates, ownership, pricing computation. |
| Auth service | Password hashing/compare, token issuance, refresh rotation, reuse detection, session revocation. |
| Payment service | Amount recomputation, idempotent replay, event mapping, refund limits. |
| Package service | Pricing/capacity consistency, slug generation, availability validation. |
| AI service | Context allowlisting, output validation, unknown package id rejection. |
| Validators | Required fields, enum values, id format, unknown query keys. |
| Error handler | Mapping of Mongoose errors and unknown errors to the standard envelope. |

## 4. Backend integration tests

For each route in [Backend routes](../backend/routes.md):

- success response matches the documented envelope;
- validation failure returns documented `error.code`;
- unauthenticated request returns 401;
- each role is tested against the matrix in [Role permissions](../security/role-permissions.md);
- cross-owner access returns the documented status;
- pagination `meta` is correct.

Focused integration suites:

- auth login → refresh → logout lifecycle;
- booking creation → confirm → cancel with timeline assertions;
- checkout → webhook success → booking payment status;
- webhook replay returns `duplicate: true` without double updates;
- package create → image upload → unpublish;
- manager dashboard aggregations with seeded fixtures.

## 5. Frontend component tests

| Component type | Required cases |
| --- | --- |
| Primitives | Render, disabled/loading state, accessible label. |
| Forms | Validation messages, submit disabled while pending, API error display. |
| Lists | Loading skeleton, empty state, populated rows, pagination controls. |
| Status badges | Every enum value maps to a label. |
| Role-gated UI | Manager-only controls hidden for customers. |
| AI panel | Loading, success, provider error, rate-limit message. |

## 6. End-to-end scenarios (planned)

1. Guest browses `/packages` and opens a package detail page.
2. Customer registers, logs in, creates a booking, and starts checkout.
3. Customer views booking timeline and payment status.
4. Manager confirms a pending booking and updates status.
5. Manager creates a package and toggles availability.
6. Customer receives 403/redirect when navigating directly to `/manager`.
7. Session expires and silent refresh restores the request.

## 7. Contract tests

- Validate example requests/responses against `api/openapi.yaml`.
- Ensure every documented endpoint exists in the route registry and vice versa.
- Fail CI when a response field is undocumented.

## 8. Fixtures

Planned fixture set:

| Fixture | Notes |
| --- | --- |
| `customerUser`, `managerUser`, `adminUser` | Distinct roles. |
| `category`, `package` | Active and inactive variants. |
| `pendingBooking`, `confirmedBooking`, `cancelledBooking` | Cover state machine. |
| `initiatedPayment`, `succeededPayment`, `refundedPayment` | Cover payment states. |
| `succeededWebhookEvent`, `invalidSignatureEvent` | Webhook handling. |

No password or secret values are stored in fixtures.

## 9. Coverage expectations

Coverage thresholds are a **Design Decision pending**. Suggested minimums: services 80%, routes 70%, critical workflows 100% of transition cases.

## 10. CI integration (planned)

```text
install → lint → typecheck/build → unit → integration → e2e → contract → report
```

Both `web` and `api` must pass before merge. See [Git workflow](git-workflow.md).

## 11. Definition of done

- Relevant tests added and passing.
- Contract documents updated.
- No secrets in tests or fixtures.
- New endpoints present in `openapi.yaml` and [Routes](../backend/routes.md).
- New collections present in [Schemas](../database/schemas.md).

## 12. Related documents

- [Coding conventions](coding-conventions.md)
- [Installation](../setup/installation.md)
- [API overview](../api/api-overview.md)
