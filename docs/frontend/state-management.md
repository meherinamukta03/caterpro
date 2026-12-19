---
title: Frontend State Management
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend State Management

> **Status: Design Specification — Planned.** No stores, hooks, or cache configuration exist yet.

## 1. State ownership model

| State kind | Owner | Example | Persistence |
| --- | --- | --- | --- |
| Server data | TanStack Query | Package list, booking detail, dashboard KPIs | Cache in memory; refetch on focus |
| Session/auth | Zustand `auth-store` plus React context | Access token, current user summary, status flags | Access token in memory only; refresh via cookie |
| Ephemeral UI | Local component state or `ui-store` | Open dialogs, active tab, toast queue | None |
| Draft input | Zustand `booking-draft-store` | Multi-step booking form values | Session storage planned; clear after submit |
| Form field state | React Hook Form | Individual inputs and validation errors | None |
| Route state | URL query parameters | Filters, page number, sort order | Browser history |

Rule: if data originates from the API, TanStack Query is the source of truth. Do not copy API responses into Zustand.

## 2. Query key factory

Planned keys live in `src/lib/query-keys.ts`. They must be deterministic and hierarchical so invalidation is predictable.

```ts
// Planned example
export const queryKeys = {
  packages: {
    all: ['packages'] as const,
    list: (filters: PackageFilters) =>
      ['packages', 'list', filters] as const,
    detail: (slug: string) => ['packages', 'detail', slug] as const,
  },
  bookings: {
    all: ['bookings'] as const,
    mine: (filters: BookingFilters) =>
      ['bookings', 'mine', filters] as const,
    detail: (id: string) => ['bookings', 'detail', id] as const,
  },
  payments: {
    all: ['payments'] as const,
    mine: () => ['payments', 'mine'] as const,
  },
  manager: {
    dashboard: (range: string) =>
      ['manager', 'dashboard', range] as const,
    bookings: (filters: ManagerBookingFilters) =>
      ['manager', 'bookings', filters] as const,
  },
  ai: {
    conversation: (id: string) => ['ai', 'conversation', id] as const,
  },
};
```

## 3. Cache policy (planned)

| Data | `staleTime` | `gcTime` | Refetch behavior |
| --- | --- | --- | --- |
| Public package list | 5 minutes | 30 minutes | On mount and on reconnection. |
| Package detail | 5 minutes | 30 minutes | On mount. |
| Booking list/detail | 30 seconds | 5 minutes | On focus; invalidate after mutation. |
| Payment status | 15 seconds while pending | 2 minutes | Poll until terminal state. |
| Manager dashboard | 60 seconds | 5 minutes | On focus and manual refresh. |
| AI conversation | 0 | 5 minutes | No automatic refetch. |

Do not poll completed bookings or terminal payments.

## 4. Mutation invalidation map

| Mutation | Invalidates |
| --- | --- |
| Create booking | `bookings.mine`, `manager.dashboard` |
| Cancel booking | `bookings.detail(id)`, `bookings.mine`, `manager.bookings` |
| Confirm / status change | `bookings.detail(id)`, `bookings.mine`, `manager.bookings`, `manager.dashboard` |
| Payment checkout created | `payments.mine`, `bookings.detail(id)` |
| Webhook-driven status change observed | `payments.mine`, `bookings.detail(id)` |
| Package create/update/delete | `packages.all`, category listings, manager dashboard |
| Category update | `packages.all`, category listings |
| Profile update | Current user query |

## 5. Auth store design

```ts
// Planned shape — web/src/store/auth-store.ts
type AuthState = {
  accessToken: string | null;
  user: { id: string; name: string; email: string; role: UserRole } | null;
  status: 'idle' | 'authenticating' | 'authenticated' | 'unauthenticated';
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
};
```

Constraints:

- The access token is never written to `localStorage` or `sessionStorage`.
- The refresh token is set by the API in an httpOnly cookie; JavaScript cannot read it.
- On page load, the app attempts one silent refresh before rendering protected content.
- On logout, client state is cleared and the API logout endpoint revokes the refresh session.

See [Frontend authentication](authentication.md) and [JWT verification](../security/jwt-verification.md).

## 6. Booking draft store

The booking flow spans several route steps, so draft values need temporary storage.

```ts
// Planned shape — web/src/store/booking-draft-store.ts
type BookingDraft = {
  packageId: string | null;
  event: {
    name: string;
    type: string;
    date: string;
    startTime: string;
    venue: string;
    guestCount: number;
    notes?: string;
  };
  contact: { name: string; email: string; phone: string };
};
```

Rules:

- Validate each step with the same Zod schema used by `POST /api/v1/bookings`.
- Clear the draft after a successful booking creation.
- Never store card details, provider tokens, or payment credentials in the draft.

## 7. Server-rendered data

Public package pages may prefetch data on the server and hydrate the TanStack Query cache. Protected pages should not attempt to forward cookies to the API from the server; the browser performs authenticated requests. See [Frontend API integration](api-integration.md).

## 8. Avoided patterns

| Anti-pattern | Why | Alternative |
| --- | --- | --- |
| Mirroring API responses into Zustand | Two sources of truth and stale data. | Query cache |
| Storing token in localStorage | XSS token theft. | Memory + httpOnly refresh cookie |
| Global mutable objects for filters | Breaks URL sharing and back navigation. | Query parameters |
| Polling all booking lists | Unnecessary load. | Invalidate on mutation |
| Calling the API inside primitive components | Coupling and duplicate requests. | Hooks in containers |

## 9. Related documents

- [Frontend folder structure](folder-structure.md)
- [API integration](api-integration.md)
- [Frontend authentication](authentication.md)
- [Components](components.md)
