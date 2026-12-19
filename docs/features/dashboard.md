---
title: Dashboard
status: Planned
last_reviewed: 2026-12-19
---

# Dashboard

> **Status: Planned.** No dashboards exist yet.

## 1. Purpose

Dashboards give each role a task-oriented view of CaterPro. Data comes from the API; the frontend never computes business metrics from raw collections.

## 2. Dashboard variants

| Variant | Route | Roles |
| --- | --- | --- |
| Customer overview | `/dashboard` | `CUSTOMER`, `MANAGER`, `ADMIN` |
| Manager operations | `/manager` | `MANAGER`, `ADMIN` |
| Admin user administration | Path unspecified | `ADMIN` only |

## 3. Customer overview widgets

| Widget | Data source | Behavior |
| --- | --- | --- |
| Upcoming bookings | `GET /bookings?status=CONFIRMED&scope=own` | Shows next confirmed booking with event date and venue. |
| Recent payments | `GET /payments?scope=own` | Last five payments with status badges. |
| Booking quick actions | Client-side links | New booking, view all bookings. |
| AI assistant entry | `POST /ai/chat` | Opens assistant panel with package context. |
| Profile completion | `GET /users/me` | Prompts for missing phone/address (planned). |

Empty state: "No upcoming bookings" with a link to `/packages`.

## 4. Manager operations widgets

| Widget | Data source | Behavior |
| --- | --- | --- |
| Booking counts by status | `GET /manager/dashboard` | Status cards for pending, confirmed, in progress, completed. |
| Revenue summary | `GET /manager/dashboard` | Succeeded, refunded, and net amounts in configured currency. |
| Upcoming events | `GET /manager/bookings?from=&to=` | Next confirmed/in-progress events. |
| Payment alerts | `GET /manager/payments?status=FAILED` | Failed or stale payments requiring action. |
| Top packages | `GET /manager/dashboard` | Highest booking counts in range. |
| Shortcuts | Client-side links | Create package, manage categories, view reports. |

## 5. Report views

| Page | API | Content |
| --- | --- | --- |
| `/manager/reports` | `/manager/reports/revenue`, `/manager/reports/packages` | Revenue series and package performance table. |

Filters: `from`, `to`, `granularity`, top-N limit. Charts are planned; the chart library is **Unknown / Unavailable**.

## 6. Data refresh policy

| Widget | Refresh |
| --- | --- |
| Public metrics | Cache 60 s on the client. |
| Booking/payment lists | Refetch on focus and after mutations. |
| Pending payment status | Poll only while non-terminal. |
| Reports | Manual refresh plus 60 s stale time. |

See [State management](../frontend/state-management.md).

## 7. Permissions

- Customer widgets never expose staff data.
- Manager dashboard returns `403 INSUFFICIENT_PERMISSION` for customers.
- Admin-only user administration must be gated by role in both UI and API.
- UI gating is never an authorization boundary. See [Role permissions](../security/role-permissions.md).

## 8. Sequence for manager dashboard load

```mermaid
sequenceDiagram
    participant M as Manager browser
    participant W as /manager page
    participant A as API
    participant D as MongoDB

    M->>W: Navigate to /manager
    W->>A: GET /manager/dashboard?from&to
    A->>A: authenticate + authorize manager.dashboard
    A->>D: Aggregations for bookings, revenue, top packages
    D-->>A: Results
    A-->>W: Success envelope
    W-->>M: Render KPI cards and lists
```

## 9. Error and empty states

| State | Behavior |
| --- | --- |
| No bookings in range | Zero-valued cards with explanatory text. |
| API error | Retry button; show `requestId` in a support hint. |
| Forbidden | Access-denied view with link to `/dashboard`. |
| Session expired | Redirect to login with `next=/manager`. |

## 10. Related documents

- [Manager API](../api/manager-api.md)
- [Aggregation](../database/aggregation.md)
- [Routing](../frontend/routing.md)
- [Components](../frontend/components.md)
