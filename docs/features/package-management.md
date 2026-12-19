---
title: Package Management
status: Planned
last_reviewed: 2026-12-19
---

# Package Management

> **Status: Planned.** No catalog exists yet.

## 1. Purpose

Package management lets staff author, price, publish, and maintain catering packages. Customers consume the published catalog; bookings and AI recommendations read from the same catalog.

Contracts: [Package API](../api/package-api.md), [Category API](../api/category-api.md). Persistence: [Schemas](../database/schemas.md#5-packages).

## 2. Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft : staff creates package
    Draft --> Published : availability.isActive = true
    Published --> Hidden : availability.isActive = false
    Hidden --> Published : re-activated
    Published --> Unpublished : deletedAt set
    Hidden --> Unpublished : deletedAt set
    Unpublished --> [*]
```

There is no explicit `draft` boolean in the planned schema: a package is effectively a draft while `availability.isActive` is `false`.

## 3. Authoring fields

| Group | Fields |
| --- | --- |
| Identity | `name`, `slug` (generated), `summary`, `description`, `categoryId` |
| Pricing | `basePriceMinor`, `currency`, `pricing.type`, guest bounds, extra guest price |
| Content | `inclusions`, `exclusions`, `menus`, `images` |
| Capacity | `capacity.minGuests`, `capacity.maxGuests` |
| Logistics | `leadTimeHours`, `durationHours`, `serviceAreas` |
| Discovery | `tags`, `availability`, `rating` (denormalized) |

## 4. Pricing rules

| Pricing type | Computation (planned) |
| --- | --- |
| `FIXED` | `totalMinor = basePriceMinor` for the event. |
| `PER_PERSON` | `totalMinor = basePriceMinor * guestCount`; `quantity = guestCount`. |

Validation:

- `basePriceMinor ≥ 0`.
- `capacity.minGuests ≤ capacity.maxGuests`.
- Pricing guest bounds must align with capacity.
- `extraGuestPriceMinor` is optional and requires further business confirmation before use in calculation; the current blueprint does **not** apply it automatically.

## 5. Availability management

`availability` supports:

- `isActive` — publication switch.
- `unavailableDates` — explicit blackout days.
- `weeklyBlackout` — recurring weekdays, 0 = Sunday through 6 = Saturday.

Booking creation and rescheduling consult these fields. See [Booking workflow](booking-workflow.md).

Planned UI behavior in `/manager/packages`:

1. Toggle `isActive` without editing other fields.
2. Add/remove blackout dates through a date picker.
3. Select recurring weekdays.
4. Show a confirmation before deactivating a package with upcoming bookings.

## 6. Category relationship

- A package must reference exactly one category.
- Category deactivation hides its packages from public queries.
- A category cannot be deleted while active packages reference it.
- See [Relationships](../database/relationships.md).

## 7. Image management

| Rule | Detail |
| --- | --- |
| Upload | `POST /packages/:id/images`, `multipart/form-data`, field `image`. |
| Types | Planned: JPEG, PNG, WebP. |
| Size | Bounded by server configuration. |
| Primary | At most one image has `isPrimary: true`. |
| Removal | `DELETE /packages/:id/images/:imageId`; reassign primary when needed. |
| Storage | Local disk in development; object storage planned for production. |

Client-side type/size checks are UX only; the server re-validates.

## 8. Publishing checklist

Before setting `isActive: true`, the service should verify:

- category exists and is active;
- name, summary, and at least one image are present;
- pricing and capacity are consistent;
- lead time is non-negative;
- service areas are non-empty.

Failure returns `422 BUSINESS_RULE_VIOLATION`.

## 9. Update and unpublish rules

- Updates do not change historical bookings; `packageSnapshot` preserves the booked price/name.
- Unpublishing sets `deletedAt` and removes the package from public queries.
- Existing bookings remain valid.
- Deletion is blocked when active bookings exist (planned rule, confirm before implementation).

## 10. Read models

| Consumer | Fields used |
| --- | --- |
| Public catalog | summary, price, capacity, rating, primary image, category. |
| Package detail | full document projection. |
| Booking service | pricing, capacity, availability, lead time, snapshot. |
| AI service | name, summary, price, tags, service areas, rating, availability. |
| Manager reports | bookings and revenue joined by `packageId`. |

## 11. Frontend touchpoints

| Page | Capability |
| --- | --- |
| `/packages` | Filter and paginate published packages. |
| `/packages/[slug]` | Detail and booking CTA. |
| `/categories/[slug]` | Category-filtered catalog. |
| `/manager/packages` | List, publish/unpublish, availability controls. |
| `/manager/packages/new` | Create form. |
| `/manager/packages/[id]/edit` | Edit form and image management. |
| `/manager/categories` | Category management. |

## 12. Related documents

- [Package API](../api/package-api.md)
- [Category API](../api/category-api.md)
- [Dashboard](dashboard.md)
- [AI assistant](ai-assistant.md)
- [Aggregation](../database/aggregation.md)
