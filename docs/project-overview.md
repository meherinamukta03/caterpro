---
title: Project Overview
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Project Overview

> **Status: Design Specification — Planned.** Feastify has no application source code yet. All capabilities below are planned, not implemented.

## 1. Document purpose

This document defines what Feastify is intended to be, who it serves, what it should do, and which technologies are proposed to deliver it. It is the entry point for anyone joining the project.

## 2. Product purpose

Feastify is planned as a web platform for managing catering services end to end: discovering catering packages, placing and tracking bookings, paying for services, and giving staff operational tools to manage catalog, schedule, and revenue.

**Problem statement (Assumption):** Customers currently arrange catering through scattered manual communication, making it hard to compare packages, confirm dates, track payment, and manage changes. Feastify is intended to centralize this workflow.

## 3. Objectives

| ID | Objective | Success criterion (planned) |
| --- | --- | --- |
| O-01 | Provide a searchable catering package catalog | Public users can filter by category, price, guest count, and availability. |
| O-02 | Standardize the booking lifecycle | Every booking follows the documented state machine in [Booking workflow](features/booking-workflow.md). |
| O-03 | Make payment status explicit and traceable | Payment state is derived from signed provider events, not client claims. |
| O-04 | Give staff operational visibility | Managers have a dashboard for bookings, revenue, and catalog management. |
| O-05 | Reduce repetitive support questions | An AI assistant answers package and booking questions using controlled context. |
| O-06 | Enforce least-privilege access | Every protected endpoint is gated by the permission matrix in [Role permissions](security/role-permissions.md). |
| O-07 | Support safe future growth | Modular backend boundaries allow features to be added without cross-module coupling. |

## 4. Target users

| Role | Description | Primary needs |
| --- | --- | --- |
| `CUSTOMER` | End user planning an event | Browse packages, create and track bookings, pay, manage profile. |
| `MANAGER` | Catering operations staff | Manage packages and categories, confirm and schedule bookings, view revenue, issue refunds. |
| `ADMIN` | System owner | Manage users and role assignments, review audit logs, configure platform settings. |
| Guest (unauthenticated) | Visitor evaluating the service | Browse public packages and categories; prompted to log in for booking. |

## 5. Functional scope

All items are **Planned**.

| ID | Capability | Summary | Detail |
| --- | --- | --- | --- |
| F-01 | Authentication | Registration, login, logout, refresh, password reset. | [Authentication API](api/authentication-api.md) |
| F-02 | User profile | View and update own profile; admin user administration. | [User API](api/user-api.md) |
| F-03 | Package catalog | Public browsing and staff CRUD for packages. | [Package API](api/package-api.md) |
| F-04 | Categories | Hierarchical category management. | [Category API](api/category-api.md) |
| F-05 | Booking | Create, view, amend, cancel, and progress bookings. | [Booking API](api/booking-api.md) |
| F-06 | Payment | Checkout, status lookup, refund, webhook handling. | [Payment API](api/payment-api.md) |
| F-07 | Manager operations | Dashboard, scoped booking and payment lists, reports. | [Manager API](api/manager-api.md) |
| F-08 | AI assistant | Recommendations, conversational help, booking summaries. | [AI API](api/ai-api.md) |
| F-09 | Security | JWT auth, RBAC, validation, rate limiting, audit logging. | [Security overview](security/security-overview.md) |

## 6. Non-functional requirements (planned targets)

These are design targets, not measured results.

| Area | Target |
| --- | --- |
| Availability | Stateless API nodes behind a load balancer; MongoDB replica set in production. |
| Performance | Catalog list responses target p95 < 300 ms with indexes and pagination. |
| Security | No secrets in client bundles or repositories; all inputs validated server-side. |
| Auditability | State-changing staff actions recorded in `audit_logs`. |
| Maintainability | One module per domain; controller → service → repository dependency direction. |
| Observability | Structured logs with `requestId`; health endpoint; planned metrics endpoint. |
| Accessibility | Semantic HTML, keyboard-navigable controls, WCAG 2.1 AA target for UI. |
| Compatibility | Current stable Chrome, Firefox, Safari, and Edge. |

## 7. Proposed technology stack

> All technologies below are **proposed design decisions**. No package is installed and no configuration file exists yet.

### 7.1 Frontend (`web/`)

| Concern | Proposal | Reason |
| --- | --- | --- |
| Framework | Next.js (App Router) | Server rendering for public catalog, file-based routing, React integration. |
| Language | TypeScript (strict) | Shared contracts with the backend and compile-time safety. |
| Styling | Tailwind CSS | Utility-first styling with a shared theme. |
| UI primitives | shadcn/ui-style local components | Owned source, accessible defaults, no runtime UI dependency lock-in. |
| Server cache | TanStack Query | Request deduplication, cache invalidation, retry policy. |
| Client state | Zustand | Small, explicit stores for auth session and UI state. |
| Forms | React Hook Form + Zod schema sharing | Uncontrolled forms with the same validation rules used on the API. |
| Icons | Lucide React | Consistent icon set. |
| Tests | Vitest + Testing Library + Playwright | Planned unit, component, and end-to-end coverage. |

### 7.2 Backend (`api/`)

| Concern | Proposal | Reason |
| --- | --- | --- |
| Runtime | Node.js 20 LTS | Long-term support and ecosystem compatibility. |
| Framework | Express 4/5 with TypeScript | Simple, explicit middleware pipeline; fits modular monolith. |
| Database | MongoDB with Mongoose | Flexible catalog schema and aggregation support. |
| Validation | Zod | Shared schemas with frontend; parse at the boundary. |
| Auth | `jsonwebtoken` + `bcryptjs` | Signed tokens and password hashing with no external auth service. |
| Uploads | `multer` (local disk in dev, object storage planned) | Package image ingestion. |
| Logging | Structured JSON logger (for example Pino) | Correlation by `requestId`. |
| API docs | OpenAPI 3.1 YAML at `api/openapi.yaml` | Contract-first development. |
| Tests | Vitest + Supertest | Planned unit and HTTP integration tests. |

### 7.3 External integrations

| Integration | Purpose | Status |
| --- | --- | --- |
| Payment provider | Checkout sessions and webhook events | Planned; provider choice Unknown / Unavailable. |
| AI provider | LLM inference for chat and recommendations | Planned; provider choice Unknown / Unavailable. |
| Email provider | Booking and payment notifications | Planned; provider choice Unknown / Unavailable. |
| Object storage | Package images | Planned; local disk only in development. |

See [Environment variables](setup/environment-variables.md) for the canonical variable names. Secret values are never documented.

## 8. High-level capability map

```mermaid
flowchart LR
    Guest[Guest visitor] --> Catalog[Package catalog]
    Customer[Customer] --> Booking[Booking workflow]
    Customer --> Payment[Payment workflow]
    Customer --> Assistant[AI assistant]
    Manager[Manager] --> Ops[Operations dashboard]
    Manager --> Catalog
    Admin[Admin] --> Users[User administration]
    Booking --> Payment
    Booking --> Ops
    Payment --> Ops
    Assistant --> Catalog
    Assistant --> Booking
```

## 9. Requirement traceability

The official assignment brief is **Unknown / Unavailable** in this workspace. The table below maps the requested documentation areas to planned artifacts. Confirm wording and scope against the brief before implementation.

| Requirement area | Documented in | Status |
| --- | --- | --- |
| Frontend architecture and pages | [Frontend folder structure](frontend/folder-structure.md), [Routing](frontend/routing.md) | Planned |
| Backend modular architecture | [Backend architecture](backend/architecture.md), [Modules](backend/modules.md) | Planned |
| Authentication and JWT | [Backend authentication](backend/authentication.md), [JWT verification](security/jwt-verification.md) | Planned |
| Role-based authorization | [Authorization](backend/authorization.md), [Role permissions](security/role-permissions.md) | Planned |
| Package and category management | [Package management](features/package-management.md), [Package API](api/package-api.md) | Planned |
| Booking workflow | [Booking workflow](features/booking-workflow.md), [Booking API](api/booking-api.md) | Planned |
| Payment workflow | [Payment workflow](features/payment-workflow.md), [Payment API](api/payment-api.md) | Planned |
| Dashboard | [Dashboard](features/dashboard.md), [Manager API](api/manager-api.md) | Planned |
| AI assistant | [AI assistant](features/ai-assistant.md), [AI API](api/ai-api.md) | Planned |
| MongoDB schemas and aggregation | [Schemas](database/schemas.md), [Aggregation](database/aggregation.md) | Planned |
| Setup and deployment | [Installation](setup/installation.md), [Deployment](setup/deployment.md) | Planned |

## 10. Explicitly out of scope (planned)

- Native mobile applications.
- Multi-vendor marketplace: Feastify models a single operator with staff roles.
- Inventory and procurement beyond package inclusions.
- Offline-first client behavior.
- Email/SMS template authoring UI; provider templates are configuration.
- Public reviews and ratings submission. Rating fields are denormalized aggregates only.

## 11. Unknown / unavailable information

| Item | Reason |
| --- | --- |
| Official assignment brief text | Not present in the workspace. |
| Exact UI screens and brand assets | Not supplied. |
| Payment provider name and fee model | Not supplied; contract is provider-agnostic. |
| AI provider and model name | Not supplied; configured by environment variable. |
| Hosting platform and domain | Not supplied; deployment is described generically. |
| Data retention policy | Must be agreed before production launch. |

## 12. Related documents

- [System architecture](system-architecture.md)
- [Project structure](project-structure.md)
- [API overview](api/api-overview.md)
- [Security overview](security/security-overview.md)
