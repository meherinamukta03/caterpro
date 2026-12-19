---
title: Frontend Components
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Frontend Components

> **Status: Design Specification — Planned.** No components exist yet. Contracts below are design guidance.

## 1. Component taxonomy

| Layer | Folder | Responsibility | May call hooks? |
| --- | --- | --- | --- |
| Primitives | `src/components/ui/` | Accessible, styled building blocks with no domain knowledge. | No |
| Layout | `src/components/layout/` | Shells, headers, footers, sidebars, breadcrumbs. | Yes, for session/navigation |
| Domain | `src/components/packages/`, `booking/`, `payment/`, `ai/`, `user/` | Compose primitives into domain UI. | Yes |
| Common | `src/components/common/` | Empty states, error states, pagination, skeletons. | No |
| Pages | `src/app/**/page.tsx` | Fetch initial data, compose domain components, handle route params. | Yes |

## 2. Design rules

1. Primitives accept props and emit events; they never know about bookings or payments.
2. Domain components receive typed data and callbacks; they do not own API clients.
3. Data-fetching hooks live under `src/hooks/` and are called by pages or containers.
4. Every interactive control must be keyboard reachable and have an accessible name.
5. Use semantic HTML before adding ARIA roles.
6. Styling uses Tailwind utility classes; repeated class sets are extracted into primitives.
7. No inline styles for values that can come from user input.
8. Components must render a meaningful loading, empty, and error state.

## 3. Planned component inventory

### 3.1 Primitives (`ui/`)

| Component | Purpose | Key props (planned) |
| --- | --- | --- |
| `Button` | Actions with consistent variants. | `variant`, `size`, `isLoading`, `disabled`, `onClick` |
| `Input` | Text entry with label and error display. | `label`, `error`, `type`, registration props |
| `Select` | Single-choice selection. | `options`, `value`, `onValueChange` |
| `Dialog` | Modal confirmation and forms. | `open`, `onOpenChange`, `title`, `description` |
| `Badge` | Status and tag display. | `tone`, `children` |
| `Card` | Surface container for summaries. | `title`, `children`, `footer` |
| `Skeleton` | Loading placeholder. | `className` |
| `Tabs` | Section switching. | `items`, `value`, `onValueChange` |

### 3.2 Layout (`layout/`)

| Component | Purpose |
| --- | --- |
| `SiteHeader` | Public navigation and login/session controls. |
| `SiteFooter` | Legal and navigation links. |
| `DashboardShell` | Sidebar + content frame for customer area. |
| `ManagerShell` | Sidebar + content frame for manager area. |
| `Breadcrumbs` | Route hierarchy display. |
| `UserMenu` | Profile, role indicator, and logout. |

### 3.3 Package (`packages/`)

| Component | Purpose | Data source |
| --- | --- | --- |
| `PackageGrid` | Responsive grid of package cards. | `GET /api/v1/packages` |
| `PackageCard` | Summary, price, guest range, primary image. | One catalog item |
| `PackageFilters` | Category, price, guest count, search, sort. | Query parameters |
| `PackageDetail` | Full package view with inclusions and CTA. | `GET /api/v1/packages/:slug` |
| `AvailabilityNotice` | Shows lead time and blackout information. | Package availability object |

### 3.4 Booking (`booking/`)

| Component | Purpose |
| --- | --- |
| `BookingForm` | Multi-step creation: package → event details → contact → review. |
| `BookingSummary` | Price breakdown and event summary. |
| `BookingStatusBadge` | Maps backend `status` to a labeled, colored badge. |
| `BookingTimeline` | Renders the backend `timeline` array. |
| `BookingList` | Filterable table of bookings. |
| `CancelBookingDialog` | Confirmation and reason capture before cancellation. |

### 3.5 Payment (`payment/`)

| Component | Purpose |
| --- | --- |
| `CheckoutSummary` | Shows total and redirects to provider checkout URL. |
| `PaymentStatusBadge` | Maps backend payment `status` to UI state. |
| `PaymentHistoryTable` | Lists payments with dates and amounts. |
| `RefundDialog` | Manager-only confirmation for refunds. |

### 3.6 AI (`ai/`)

| Component | Purpose |
| --- | --- |
| `AiAssistantPanel` | Chat surface with composer and message list. |
| `AiMessage` | Renders a single message with role distinction. |
| `RecommendationCard` | Displays an AI-recommended package with rationale. |
| `AiContextNotice` | Explains that answers are based on catalog data. |

### 3.7 Common (`common/`)

| Component | Purpose |
| --- | --- |
| `EmptyState` | No-data message with an optional action. |
| `ErrorState` | Retryable error display using API error codes. |
| `Pagination` | Page controls driven by `meta` from the API. |
| `PageHeader` | Consistent page title and action slot. |

## 4. Illustrative prop contract

The following is a **planned example** for a domain component. It is not existing code.

```tsx
// web/src/components/packages/PackageCard.tsx — planned contract
import type { PackageSummary } from '@/types/package';

type PackageCardProps = {
  packageItem: PackageSummary;
  onSelect: (slug: string) => void;
  isLoading?: boolean;
};

export function PackageCard({
  packageItem,
  onSelect,
  isLoading = false,
}: PackageCardProps) {
  // Planned implementation: accessible card with price and guest range.
  return null;
}
```

Field names in `PackageSummary` must match the API response defined in [Package API](../api/package-api.md).

## 5. Status and enum mapping

UI labels are derived from backend enums; never invent new statuses in the UI.

| Backend enum | UI label (planned) |
| --- | --- |
| `DRAFT` | Draft |
| `PENDING` | Awaiting confirmation |
| `CONFIRMED` | Confirmed |
| `IN_PROGRESS` | In progress |
| `COMPLETED` | Completed |
| `CANCELLED` | Cancelled |
| `REJECTED` | Rejected |

Payment status mapping is defined in [Payment workflow](../features/payment-workflow.md).

## 6. Conditional rendering by role

Use `src/config/permissions.ts` for UI gating only. The API remains authoritative.

```ts
// Planned example — UI gating helper
const canManagePackages = (role: UserRole) =>
  role === 'MANAGER' || role === 'ADMIN';
```

A hidden button is not an authorization control. See [Role permissions](../security/role-permissions.md).

## 7. Accessibility checklist

- All form inputs have associated labels.
- Dialogs trap focus, close on Escape, and restore focus.
- Status is conveyed by text, not color alone.
- Images have meaningful `alt` text; decorative images use empty `alt`.
- Tables use proper `th` and `scope` markup.
- Focus rings remain visible.

## 8. Testing expectations

Planned tests per component: default render, loading state, empty state, error state, keyboard interaction, and role-based visibility. See [Testing](../development/testing.md).

## 9. Related documents

- [Frontend folder structure](folder-structure.md)
- [Routing](routing.md)
- [State management](state-management.md)
- [API overview](../api/api-overview.md)
