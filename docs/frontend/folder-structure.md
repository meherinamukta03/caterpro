---
title: Frontend Folder Structure
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend Folder Structure

> **Status: Design Specification — Planned.** The `web/` directory does not exist yet. This tree is the intended layout.

## 1. Principles

1. Colocate code by concern, not by page.
2. `src/app/` contains routes and layouts only; reusable UI lives in `src/components/`.
3. Components never call the network directly; they use hooks that call `src/lib/api-client.ts`.
4. Types mirror the API contracts in [API overview](../api/api-overview.md).
5. Next.js 16 route gating belongs in `src/proxy.ts`; `middleware.ts` is reserved for earlier Next versions.

## 2. Planned tree

```text
web/
├── public/
│   ├── images/
│   │   ├── packages/              # Planned package imagery
│   │   └── brand/                 # Planned brand assets
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                       # Home
│   │   │   ├── about/page.tsx
│   │   │   ├── contact/page.tsx
│   │   │   ├── packages/
│   │   │   │   ├── page.tsx                   # Catalog with filters
│   │   │   │   └── [slug]/page.tsx            # Package detail
│   │   │   └── categories/[slug]/page.tsx
│   │   ├── (auth)/
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   ├── (customer)/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx                   # Overview
│   │   │       ├── bookings/
│   │   │       │   ├── page.tsx
│   │   │       │   ├── new/page.tsx
│   │   │       │   └── [id]/page.tsx
│   │   │       ├── payments/page.tsx
│   │   │       └── profile/page.tsx
│   │   ├── (manager)/
│   │   │   └── manager/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx                   # Operations dashboard
│   │   │       ├── packages/
│   │   │       │   ├── page.tsx
│   │   │       │   ├── new/page.tsx
│   │   │       │   └── [id]/edit/page.tsx
│   │   │       ├── categories/page.tsx
│   │   │       ├── bookings/
│   │   │       │   ├── page.tsx
│   │   │       │   └── [id]/page.tsx
│   │   │       ├── payments/page.tsx
│   │   │       └── reports/page.tsx
│   │   ├── api/                               # Reserved BFF proxy routes
│   │   │   └── health/route.ts
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── error.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                                # Button, Input, Select, Dialog, Badge...
│   │   ├── layout/                            # SiteHeader, SiteFooter, DashboardShell, Sidebar
│   │   ├── packages/                          # PackageCard, PackageGrid, PackageFilters
│   │   ├── booking/                           # BookingForm, BookingSummary, Timeline
│   │   │                                      # BookingStatusBadge
│   │   ├── payment/                           # CheckoutSummary, PaymentStatusBadge
│   │   ├── ai/                                # AiAssistantPanel, AiMessage, RecommendationCard
│   │   ├── user/                              # ProfileForm, Avatar
│   │   └── common/                            # EmptyState, ErrorState, Pagination, Skeleton
│   ├── config/
│   │   ├── env.ts                             # Validated public env access
│   │   ├── routes.ts                          # Central route path constants
│   │   └── permissions.ts                     # Client-side UI gating helpers
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── usePackages.ts
│   │   ├── useBookings.ts
│   │   ├── usePayments.ts
│   │   ├── useManager.ts
│   │   ├── useAi.ts
│   │   ├── useDebounce.ts
│   │   └── useMediaQuery.ts
│   ├── lib/
│   │   ├── api-client.ts                      # Typed HTTP wrapper
│   │   ├── http.ts                            # Fetch configuration and interceptors
│   │   ├── query-keys.ts                      # TanStack Query key factory
│   │   ├── formatters.ts                      # Money, date, and status formatting
│   │   ├── validators.ts                      # Shared Zod schemas
│   │   └── constants.ts                       # Enums, defaults, limits
│   ├── providers/
│   │   ├── QueryProvider.tsx
│   │   ├── AuthProvider.tsx
│   │   └── ToastProvider.tsx
│   ├── store/
│   │   ├── auth-store.ts
│   │   ├── booking-draft-store.ts
│   │   └── ui-store.ts
│   ├── types/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   ├── user.ts
│   │   ├── package.ts
│   │   ├── category.ts
│   │   ├── booking.ts
│   │   ├── payment.ts
│   │   └── ai.ts
│   ├── proxy.ts                               # Planned route gating (Next 16)
│   └── middleware.ts                          # Reserved for older Next versions
├── tests/
│   ├── unit/
│   ├── component/
│   └── e2e/
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── vitest.config.ts
```

See [Routing](routing.md), [Components](components.md), and [State management](state-management.md).

## 3. Folder responsibilities

| Folder | Contains | Does not contain |
| --- | --- | --- |
| `src/app/(public)` | Publicly reachable pages and their layout. | Protected dashboards. |
| `src/app/(auth)` | Authentication pages. | Authenticated-only flows. |
| `src/app/(customer)` | Customer dashboard pages. | Manager pages. |
| `src/app/(manager)` | Manager dashboard pages. | Customer self-service pages. |
| `src/app/api` | Reserved thin proxy route handlers. | Business logic. |
| `src/components/ui` | Presentational primitives. | Network calls or domain rules. |
| `src/components/<domain>` | Domain-specific composed UI. | Direct database or provider access. |
| `src/config` | Environment access, route constants, UI permission helpers. | Secrets or runtime data. |
| `src/hooks` | Reusable data and behavior hooks. | JSX-heavy presentational output. |
| `src/lib` | Cross-cutting utilities and the HTTP client. | React components. |
| `src/providers` | Client-side context providers. | Domain services. |
| `src/store` | Small ephemeral client stores. | Server-owned data as source of truth. |
| `src/types` | API-shaped TypeScript interfaces. | Runtime logic. |
| `tests/` | Planned automated tests. | Application code. |

## 4. Import conventions (planned)

Use the `@/` alias for `src/`. Prefer shallow relative imports only within the same folder.

```ts
// Planned example
import { PackageCard } from '@/components/packages/PackageCard';
import { apiClient } from '@/lib/api-client';
import type { Booking } from '@/types/booking';
```

Dependency direction:

```text
app → components → hooks → lib → types
              ↘ store
providers → store / lib
```

Never import from `src/app/` inside `src/components/`, `src/hooks/`, or `src/lib/`.

## 5. Configuration files (planned)

| File | Purpose |
| --- | --- |
| `next.config.ts` | Image remote patterns, redirects, security headers. |
| `tsconfig.json` | Strict TypeScript, `@/*` path alias. |
| `postcss.config.mjs` | Tailwind CSS plugin. |
| `eslint.config.mjs` | Lint rules for TypeScript and React hooks. |
| `vitest.config.ts` | Unit and component test configuration. |
| `.env.example` | Variable names only; see [Environment variables](../setup/environment-variables.md). |

## 6. Relationship to backend structure

The frontend mirrors backend domain names for clarity but never imports backend files. Type names such as `Booking`, `Package`, and `Payment` correspond to the response shapes defined in [API overview](../api/api-overview.md) and [Schemas](../database/schemas.md).

## 7. Related documents

- [Project structure](../project-structure.md)
- [Routing](routing.md)
- [API integration](api-integration.md)
- [Authentication](authentication.md)
