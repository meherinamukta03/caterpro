---
title: Backend Routes
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Routes

> **Status: Design Specification — Planned.** No routes exist yet. This table is the authoritative route registry.

## 1. Mounting model

```text
app
├── /health                 (unversioned, public)
├── /health/ready           (unversioned, public)
└── /api/v1
    ├── /auth               → modules/auth/auth.routes.ts
    ├── /users              → modules/user/user.routes.ts
    ├── /categories         → modules/category/category.routes.ts
    ├── /packages           → modules/package/package.routes.ts
    ├── /bookings           → modules/booking/booking.routes.ts
    ├── /payments           → modules/payment/payment.routes.ts
    ├── /manager            → modules/manager/manager.routes.ts
    └── /ai                 → modules/ai/ai.routes.ts
```

Planned registration sketch:

```ts
// api/src/app.ts — planned sketch
app.use('/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
// ...remaining module routers
app.use(notFoundHandler);
app.use(errorHandler);
```

## 2. Health endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | None | Liveness probe; returns process status. |
| GET | `/health/ready` | None | Readiness probe; checks MongoDB and optional integrations. |

## 3. Authentication routes (9)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/auth/register` | Public | Create a `CUSTOMER` account. |
| 2 | POST | `/api/v1/auth/login` | Public | Issue access token and refresh cookie. |
| 3 | POST | `/api/v1/auth/refresh` | Refresh cookie | Rotate refresh token and issue new access token. |
| 4 | POST | `/api/v1/auth/logout` | Refresh cookie | Revoke current refresh session. |
| 5 | GET | `/api/v1/auth/me` | Access token | Return authenticated user summary. |
| 6 | POST | `/api/v1/auth/forgot-password` | Public | Request a password reset email. |
| 7 | POST | `/api/v1/auth/reset-password` | Reset token in body | Set a new password. |
| 8 | PATCH | `/api/v1/auth/change-password` | Access token | Change password for logged-in user. |
| 9 | POST | `/api/v1/auth/verify-email` | Verification token in body | Mark email as verified. |

Contract: [Authentication API](../api/authentication-api.md).

## 4. User routes (8)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/users/me` | Any authenticated | Get own profile. |
| 2 | PATCH | `/api/v1/users/me` | Any authenticated | Update own profile. |
| 3 | GET | `/api/v1/users` | `ADMIN` | List users with pagination and filters. |
| 4 | GET | `/api/v1/users/:id` | `ADMIN` | Get a user by id. |
| 5 | PATCH | `/api/v1/users/:id` | `ADMIN` | Update a user. |
| 6 | DELETE | `/api/v1/users/:id` | `ADMIN` | Soft-delete a user. |
| 7 | PATCH | `/api/v1/users/:id/role` | `ADMIN` | Change a user's role. |
| 8 | PATCH | `/api/v1/users/:id/status` | `ADMIN` | Activate or suspend a user. |

Contract: [User API](../api/user-api.md).

## 5. Category routes (6)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/categories` | Public | List active categories. |
| 2 | GET | `/api/v1/categories/:slug` | Public | Get a category by slug. |
| 3 | POST | `/api/v1/categories` | `MANAGER`, `ADMIN` | Create a category. |
| 4 | PATCH | `/api/v1/categories/:id` | `MANAGER`, `ADMIN` | Update a category. |
| 5 | DELETE | `/api/v1/categories/:id` | `MANAGER`, `ADMIN` | Soft-delete a category. |
| 6 | PATCH | `/api/v1/categories/:id/active` | `MANAGER`, `ADMIN` | Toggle active state. |

Contract: [Category API](../api/category-api.md).

## 6. Package routes (8)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/packages` | Public | List published packages with filters. |
| 2 | GET | `/api/v1/packages/:slug` | Public | Get package detail by slug. |
| 3 | POST | `/api/v1/packages` | `MANAGER`, `ADMIN` | Create a package. |
| 4 | PATCH | `/api/v1/packages/:id` | `MANAGER`, `ADMIN` | Update a package. |
| 5 | DELETE | `/api/v1/packages/:id` | `MANAGER`, `ADMIN` | Soft-delete (unpublish) a package. |
| 6 | PATCH | `/api/v1/packages/:id/availability` | `MANAGER`, `ADMIN` | Update availability windows. |
| 7 | POST | `/api/v1/packages/:id/images` | `MANAGER`, `ADMIN` | Upload an image. |
| 8 | DELETE | `/api/v1/packages/:id/images/:imageId` | `MANAGER`, `ADMIN` | Remove an image. |

Contract: [Package API](../api/package-api.md).

## 7. Booking routes (9)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/bookings` | Any authenticated | Create a booking. |
| 2 | GET | `/api/v1/bookings` | Any authenticated | List own bookings; staff may use scope filters. |
| 3 | GET | `/api/v1/bookings/:id` | Owner or staff | Get booking detail. |
| 4 | PATCH | `/api/v1/bookings/:id` | Owner (limited) or staff | Update event details/notes. |
| 5 | POST | `/api/v1/bookings/:id/cancel` | Owner or staff | Cancel a booking. |
| 6 | POST | `/api/v1/bookings/:id/confirm` | `MANAGER`, `ADMIN` | Confirm a pending booking. |
| 7 | PATCH | `/api/v1/bookings/:id/status` | `MANAGER`, `ADMIN` | Apply an allowed status transition. |
| 8 | POST | `/api/v1/bookings/:id/reschedule` | Owner (limited) or staff | Request a new event date. |
| 9 | GET | `/api/v1/bookings/:id/timeline` | Owner or staff | List timeline entries. |

Contract: [Booking API](../api/booking-api.md).

## 8. Payment routes (6)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/payments/checkout` | Any authenticated | Create a checkout session for a booking. |
| 2 | GET | `/api/v1/payments` | Any authenticated | List own payments; staff may use scope filters. |
| 3 | GET | `/api/v1/payments/:id` | Owner or staff | Get payment detail. |
| 4 | GET | `/api/v1/payments/booking/:bookingId` | Owner or staff | Get payments for a booking. |
| 5 | POST | `/api/v1/payments/:id/refund` | `MANAGER`, `ADMIN` | Refund all or part of a payment. |
| 6 | POST | `/api/v1/payments/webhook/:provider` | Public, signature-verified | Receive provider events. |

Contract: [Payment API](../api/payment-api.md).

## 9. Manager routes (8)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v1/manager/dashboard` | `MANAGER`, `ADMIN` | KPI summary for a date range. |
| 2 | GET | `/api/v1/manager/bookings` | `MANAGER`, `ADMIN` | Operations booking list. |
| 3 | GET | `/api/v1/manager/bookings/:id` | `MANAGER`, `ADMIN` | Detailed booking for staff. |
| 4 | GET | `/api/v1/manager/payments` | `MANAGER`, `ADMIN` | Operations payment list. |
| 5 | GET | `/api/v1/manager/customers` | `MANAGER`, `ADMIN` | Customer directory. |
| 6 | GET | `/api/v1/manager/customers/:id` | `MANAGER`, `ADMIN` | Customer detail with booking summary. |
| 7 | GET | `/api/v1/manager/reports/revenue` | `MANAGER`, `ADMIN` | Revenue aggregation by period. |
| 8 | GET | `/api/v1/manager/reports/packages` | `MANAGER`, `ADMIN` | Package performance aggregation. |

Contract: [Manager API](../api/manager-api.md).

## 10. AI routes (4)

| # | Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/ai/chat` | Any authenticated | Answer a user question with constrained context. |
| 2 | POST | `/api/v1/ai/recommendations` | Any authenticated | Suggest packages for an event profile. |
| 3 | GET | `/api/v1/ai/suggestions/:bookingId` | Owner or staff | Suggestions for an existing booking. |
| 4 | POST | `/api/v1/ai/summarize-booking` | `MANAGER`, `ADMIN` | Summarize a booking for staff. |

Contract: [AI API](../api/ai-api.md).

## 11. Route ordering constraints

1. Register more specific paths before parameterized paths where segment counts match.
2. Mount `notFoundHandler` after all module routers.
3. Mount `errorHandler` last, with four arguments so Express recognizes it.
4. Keep `/payments/booking/:bookingId` and `/payments/webhook/:provider` registered before `/payments/:id` to avoid ambiguous matching in future variants.
5. Health routes must not require authentication.

## 12. Versioning policy

- `/api/v1` is the initial version.
- Breaking changes require `/api/v2` with both versions running during migration.
- Non-breaking additive fields are allowed within v1.
- Removing a field is a breaking change.

## 13. Consistency checklist

- [ ] Route count: 9 + 8 + 6 + 8 + 9 + 6 + 8 + 4 = **58 versioned endpoints**, plus 2 health endpoints.
- [ ] Each route appears in `api/openapi.yaml`.
- [ ] Each route appears in one of the `api/*.md` contract documents.
- [ ] Each protected route has an explicit role requirement in [Role permissions](../security/role-permissions.md).
- [ ] No route is documented as implemented until source code exists.

## 14. Related documents

- [Backend modules](modules.md)
- [Middleware](middleware.md)
- [API overview](../api/api-overview.md)
