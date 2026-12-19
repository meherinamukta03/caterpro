---
title: Frontend Routing
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend Routing

> **Status: Design Specification — Planned.** These routes are intended, not implemented.

## 1. Routing model

The planned frontend uses the Next.js App Router with route groups. Route groups organize files without changing URLs. See [Frontend folder structure](folder-structure.md).

## 2. Public routes

| Path | Page | Purpose |
| --- | --- | --- |
| `/` | Home | Hero, featured packages, call to action. |
| `/about` | About | Service information. |
| `/contact` | Contact | Contact details and enquiry form shell. |
| `/packages` | Package catalog | Filterable, paginated list. |
| `/packages/[slug]` | Package detail | Pricing, inclusions, availability, booking CTA. |
| `/categories/[slug]` | Category listing | Packages filtered by category. |

Public routes must render without an access token.

## 3. Authentication routes

| Path | Page | Purpose |
| --- | --- | --- |
| `/login` | Login | Email and password sign-in. |
| `/register` | Register | New `CUSTOMER` account creation. |
| `/forgot-password` | Forgot password | Request reset email. |
| `/reset-password` | Reset password | Apply a reset token. |

Authenticated visitors should be redirected to `/dashboard` when they open a login or register page. See [Frontend authentication](authentication.md).

## 4. Customer routes

| Path | Purpose | Access |
| --- | --- | --- |
| `/dashboard` | Upcoming bookings, recent payments, AI entry point. | `CUSTOMER`, `MANAGER`, `ADMIN` |
| `/dashboard/bookings` | Own booking list with status filters. | Authenticated |
| `/dashboard/bookings/new` | Multi-step booking creation. | Authenticated |
| `/dashboard/bookings/[id]` | Booking detail, timeline, payment status. | Owner or staff |
| `/dashboard/payments` | Own payments with receipts. | Authenticated |
| `/dashboard/profile` | Profile and password management. | Authenticated |

## 5. Manager routes

| Path | Purpose | Access |
| --- | --- | --- |
| `/manager` | Operations dashboard and KPIs. | `MANAGER`, `ADMIN` |
| `/manager/bookings` | All bookings with filters. | `MANAGER`, `ADMIN` |
| `/manager/bookings/[id]` | Booking review and status transition. | `MANAGER`, `ADMIN` |
| `/manager/packages` | Package list and availability controls. | `MANAGER`, `ADMIN` |
| `/manager/packages/new` | Package creation form. | `MANAGER`, `ADMIN` |
| `/manager/packages/[id]/edit` | Package edit form. | `MANAGER`, `ADMIN` |
| `/manager/categories` | Category management. | `MANAGER`, `ADMIN` |
| `/manager/payments` | Payment list and refund actions. | `MANAGER`, `ADMIN` |
| `/manager/reports` | Revenue and package performance reports. | `MANAGER`, `ADMIN` |

Admin-only user administration UI is **Planned / Unspecified**: the API defines user administration in [User API](../api/user-api.md), but no admin page path was specified in the requested scope. It should be confirmed against the assignment brief.

## 6. Dynamic route parameters

| Parameter | Type | Validation (planned) |
| --- | --- | --- |
| `[slug]` | Lowercase slug | `^[a-z0-9]+(?:-[a-z0-9]+)*$`; unknown slug renders `not-found.tsx`. |
| `[id]` | 24-character hex ObjectId | Reject malformed values before calling the API. |

Do not use client-provided IDs for authorization decisions; the API re-verifies ownership. See [Authorization](../backend/authorization.md).

## 7. Query parameter conventions

| Route | Parameters | Example |
| --- | --- | --- |
| `/packages` | `category`, `minPrice`, `maxPrice`, `guests`, `q`, `sort`, `page`, `limit` | `/packages?category=wedding&guests=100&page=1` |
| `/dashboard/bookings` | `status`, `from`, `to`, `page`, `limit` | `/dashboard/bookings?status=CONFIRMED&page=2` |
| `/manager/bookings` | `status`, `managerId`, `from`, `to`, `page`, `limit` | `/manager/bookings?status=PENDING` |
| `/manager/payments` | `status`, `provider`, `page`, `limit` | `/manager/payments?status=SUCCEEDED` |

Query values map directly to the API parameters documented in each API contract. See [API overview](../api/api-overview.md).

## 8. Route protection

```mermaid
flowchart TD
    Request[Incoming route request] --> Public{Is public route?}
    Public -->|Yes| Render[Render page]
    Public -->|No| HasCookie{Has refresh cookie?}
    HasCookie -->|No| RedirectLogin[Redirect to /login with next param]
    HasCookie -->|Yes| RoleOK{Role allowed for route?}
    RoleOK -->|No| Forbidden[Render /forbidden or redirect to /dashboard]
    RoleOK -->|Yes| Render
```

Planned implementation notes:

- Route gating runs in `src/proxy.ts` on Next.js 16 (not `middleware.ts`).
- The proxy checks for the presence of the refresh cookie and a coarse role claim; it is a UX guard only.
- The API performs the authoritative check on every request. See [JWT verification](../security/jwt-verification.md).
- After login, the `next` query parameter is honored only when it is a local absolute path, preventing open redirects.

## 9. Loading, error, and not-found states

| File | Scope | Intended behavior |
| --- | --- | --- |
| `src/app/loading.tsx` | Global route fallback | Skeleton matching page structure. |
| `src/app/error.tsx` | Global client error boundary | Retry button and support message. |
| `src/app/not-found.tsx` | Unmatched route or unknown slug/id | Link back to catalog or dashboard. |
| `src/app/(manager)/manager/error.tsx` | Manager area (planned) | Staff-specific retry and report action. |

Each data-heavy page should also show local skeletons while its TanStack Query request is pending. See [State management](state-management.md).

## 10. Navigation rules

1. Define all internal paths in `src/config/routes.ts`; avoid raw string duplication.
2. Use the framework link component for internal navigation.
3. Breadcrumbs are required for detail pages in customer and manager areas.
4. Destructive actions (cancel booking, delete package) must use a confirmation dialog before calling the API.
5. After a successful mutation, invalidate the affected query keys rather than manually patching unrelated lists.

## 11. Metadata and SEO

- Public pages should export descriptive metadata, including canonical URLs.
- Detail pages should generate metadata from the package name and summary.
- Protected pages should set `robots: { index: false }`.

## 12. Related documents

- [Frontend folder structure](folder-structure.md)
- [Components](components.md)
- [Frontend authentication](authentication.md)
- [API overview](../api/api-overview.md)
