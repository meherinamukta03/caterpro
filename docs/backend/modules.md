---
title: Backend Modules
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Modules

> **Status: Design Specification — Planned.** No modules exist yet.

## 1. Module catalog

| Module | Base path | Owns | Depends on |
| --- | --- | --- | --- |
| `auth` | `/api/v1/auth` | Login, registration, token lifecycle, password flows, sessions | `user` service interface, `common`, `config` |
| `user` | `/api/v1/users` | User profiles, role/status administration | `common`, `database` |
| `category` | `/api/v1/categories` | Category CRUD, hierarchy, ordering | `common`, `database` |
| `package` | `/api/v1/packages` | Package catalog, pricing, availability, images | `category` read interface, `common`, integrations |
| `booking` | `/api/v1/bookings` | Booking lifecycle, timeline, cancellation, rescheduling | `package` read interface, `common`, `database` |
| `payment` | `/api/v1/payments` | Checkout, payment state, webhooks, refunds | `booking` read/write interface, payment adapter, `common` |
| `manager` | `/api/v1/manager` | Operational read models, dashboards, reports | Read repositories for booking/payment/package/user |
| `ai` | `/api/v1/ai` | Recommendations, chat, suggestions, summaries | AI adapter, package/booking read interfaces |

## 2. Module responsibilities in detail

### 2.1 `auth`

- Validate credentials with hashed password comparison.
- Issue access and refresh tokens.
- Rotate refresh tokens and detect reuse.
- Handle forgot/reset/change password flows.
- Publish `user.role.changed` session invalidation hooks when roles change.
- **Does not** decide business permissions beyond session validity.

Contracts: [Authentication API](../api/authentication-api.md), [Backend authentication](authentication.md).

### 2.2 `user`

- Own the `users` collection.
- Expose self-service profile update and admin user management.
- Validate role and status values against `constants/roles.ts`.
- Never return `passwordHash` or other sensitive fields.

Contracts: [User API](../api/user-api.md), [Authorization](authorization.md).

### 2.3 `category`

- Own the `categories` collection.
- Enforce unique slug and optional parent hierarchy.
- Prevent deletion of a category still referenced by active packages (planned rule).
- Maintain `sortOrder` for deterministic display.

Contracts: [Category API](../api/category-api.md), [Package management](../features/package-management.md).

### 2.4 `package`

- Own the `packages` collection.
- Author and publish packages with pricing, inclusions, capacity, and availability.
- Manage image metadata and primary image selection.
- Provide read models used by booking, AI, and public catalog pages.
- Recompute or invalidate denormalized rating fields when reviews are added in future.

Contracts: [Package API](../api/package-api.md), [Schemas](../database/schemas.md).

### 2.5 `booking`

- Own the `bookings` collection.
- Enforce the state machine in [Booking workflow](../features/booking-workflow.md).
- Validate guest count against package capacity and lead time.
- Append immutable timeline entries on every status change.
- Expose ownership-aware queries for customers and staff.

Contracts: [Booking API](../api/booking-api.md).

### 2.6 `payment`

- Own the `payments` collection.
- Create checkout sessions through the configured provider adapter.
- Verify webhook signatures and deduplicate by provider event ID.
- Reconcile failed or stale payments.
- Issue refunds and emit `payment.refunded`.

Contracts: [Payment API](../api/payment-api.md), [Payment workflow](../features/payment-workflow.md).

### 2.7 `manager`

- Owns no collections; it is a read-model and workflow module for staff.
- Aggregates booking, payment, and package data for dashboards and reports.
- Enforces manager-scoped authorization on every route.
- Never duplicates write logic from booking or payment modules.

Contracts: [Manager API](../api/manager-api.md), [Dashboard](../features/dashboard.md).

### 2.8 `ai`

- Owns the `ai_conversations` collection.
- Builds constrained context from catalog and booking read models.
- Calls the AI provider adapter with timeouts and token limits.
- Validates structured output before returning recommendations.
- Redacts personal data that is not required for the answer.

Contracts: [AI API](../api/ai-api.md), [AI assistant](../features/ai-assistant.md).

## 3. Interaction map

```mermaid
flowchart LR
    Auth[auth] --> User[user]
    Package[package] --> Category[category]
    Booking[booking] --> Package
    Payment[payment] --> Booking
    Manager[manager] --> Booking
    Manager --> Payment
    Manager --> Package
    Manager --> User
    AI[ai] --> Package
    AI --> Booking
```

Arrows represent read-through service interfaces, not direct model imports.

## 4. Module file template

```text
modules/booking/
├── booking.routes.ts       # router only
├── booking.controller.ts   # HTTP adaptation only
├── booking.service.ts      # business rules only
├── booking.validator.ts    # Zod schemas only
└── booking.types.ts        # DTOs and domain types only
```

## 5. Assignment of endpoints

| Module | Endpoints |
| --- | --- |
| `auth` | 9 authentication endpoints |
| `user` | 8 profile and administration endpoints |
| `category` | 6 category endpoints |
| `package` | 8 package endpoints |
| `booking` | 9 booking endpoints |
| `payment` | 6 payment endpoints |
| `manager` | 8 manager endpoints |
| `ai` | 4 AI endpoints |

The authoritative list is [Routes](routes.md); counts must match that table.

## 6. Rules for adding a module

1. Define the contract in `openapi.yaml` and the relevant `api/` document first.
2. Add the module folder with the five-file pattern.
3. Register its router in `app.ts` under `/api/v1`.
4. Add permissions to `constants/permissions.ts` and [Role permissions](../security/role-permissions.md).
5. Add models and indexes to [Schemas](../database/schemas.md) if it owns data.
6. Add tests before marking any capability beyond `Planned`.

## 7. Related documents

- [Folder structure](folder-structure.md)
- [Architecture](architecture.md)
- [Routes](routes.md)
- [Controllers](controllers.md)
- [Services](services.md)
