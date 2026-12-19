---
title: Package API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Package API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path

```text
/api/v1/packages
```

## 2. Package detail shape (planned)

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c11",
  "category": {
    "id": "65b1f2a4c9d4e13f8a7b2c01",
    "name": "Wedding",
    "slug": "wedding"
  },
  "name": "Wedding Feast",
  "slug": "wedding-feast",
  "summary": "Full-service wedding catering for up to 200 guests.",
  "description": "<long-form text>",
  "basePriceMinor": 15000000,
  "currency": "BDT",
  "pricing": {
    "type": "PER_PERSON",
    "minGuests": 50,
    "maxGuests": 200,
    "extraGuestPriceMinor": 150000
  },
  "inclusions": ["Menu setup", "Service staff", "Dessert table"],
  "exclusions": ["Venue", "Decorations"],
  "menus": [
    { "title": "Main", "items": ["Chicken biryani", "Beef curry", "Salad"] }
  ],
  "images": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c12",
      "url": "https://cdn.example.invalid/packages/wedding-feast-1.jpg",
      "alt": "Wedding feast setup",
      "isPrimary": true
    }
  ],
  "capacity": { "minGuests": 50, "maxGuests": 200 },
  "leadTimeHours": 72,
  "durationHours": 5,
  "serviceAreas": ["Dhaka", "Chattogram"],
  "tags": ["wedding", "buffet"],
  "availability": {
    "isActive": true,
    "unavailableDates": ["2027-02-14"],
    "weeklyBlackout": []
  },
  "rating": { "average": 4.6, "count": 12 },
  "createdBy": "65b1f2a4c9d4e13f8a7b2c09",
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-19T10:30:00.000Z"
}
```

The example domain `example.invalid` is illustrative. See [Schemas](../database/schemas.md).

## 3. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| GET | `/packages` | Public | List published packages. |
| GET | `/packages/:slug` | Public | Package detail. |
| POST | `/packages` | `MANAGER`, `ADMIN` | Create a package. |
| PATCH | `/packages/:id` | `MANAGER`, `ADMIN` | Update a package. |
| DELETE | `/packages/:id` | `MANAGER`, `ADMIN` | Unpublish (soft delete). |
| PATCH | `/packages/:id/availability` | `MANAGER`, `ADMIN` | Update availability. |
| POST | `/packages/:id/images` | `MANAGER`, `ADMIN` | Upload an image. |
| DELETE | `/packages/:id/images/:imageId` | `MANAGER`, `ADMIN` | Remove an image. |

## 4. GET `/packages`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `category` | slug | Filter by category slug. |
| `categoryId` | ObjectId | Alternative identifier filter. |
| `minPrice`, `maxPrice` | integer | Minor units. |
| `guests` | integer | Must fall within package capacity. |
| `q` | string | Text search over name and summary. |
| `tags` | comma-separated | All listed tags must match (planned). |
| `sort` | enum | `price_asc`, `price_desc`, `rating`, `newest`. |
| `page`, `limit`, `order` | Pagination | Standard. |

**Success 200**

```json
{
  "success": true,
  "message": "Packages retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c11",
      "name": "Wedding Feast",
      "slug": "wedding-feast",
      "summary": "Full-service wedding catering for up to 200 guests.",
      "categoryName": "Wedding",
      "basePriceMinor": 15000000,
      "currency": "BDT",
      "capacity": { "minGuests": 50, "maxGuests": 200 },
      "rating": { "average": 4.6, "count": 12 },
      "primaryImageUrl": "https://cdn.example.invalid/packages/wedding-feast-1.jpg"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

Only packages with `availability.isActive = true` and no `deletedAt` are returned for public callers.

## 5. GET `/packages/:slug`

**Success 200:** full package detail shape from section 2.

**Errors:** `400 VALIDATION_ERROR` (invalid slug), `404 NOT_FOUND`.

## 6. POST `/packages`

**Auth:** `MANAGER`, `ADMIN`.

**Request body (required fields marked)**

```json
{
  "categoryId": "65b1f2a4c9d4e13f8a7b2c01",
  "name": "Wedding Feast",
  "summary": "Full-service wedding catering for up to 200 guests.",
  "description": "<long-form text>",
  "basePriceMinor": 15000000,
  "currency": "BDT",
  "pricing": {
    "type": "PER_PERSON",
    "minGuests": 50,
    "maxGuests": 200,
    "extraGuestPriceMinor": 150000
  },
  "inclusions": ["Menu setup", "Service staff"],
  "exclusions": ["Venue"],
  "capacity": { "minGuests": 50, "maxGuests": 200 },
  "leadTimeHours": 72,
  "durationHours": 5,
  "serviceAreas": ["Dhaka"],
  "tags": ["wedding"]
}
```

Validation rules:

- `basePriceMinor ≥ 0`; `currency` is ISO 4217.
- `capacity.minGuests ≤ capacity.maxGuests`.
- `pricing.minGuests`/`maxGuests` must be consistent with `capacity`.
- `categoryId` must reference an existing, non-deleted category.
- `slug` is generated server-side from `name` and must be unique.

**Success 201:** full package detail shape.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid fields. |
| 409 | `CONFLICT` | Generated slug already exists. |
| 422 | `BUSINESS_RULE_VIOLATION` | Inconsistent pricing/capacity. |

## 7. PATCH `/packages/:id`

Partial update of any field accepted by `POST`, plus `menus` and `description`. Immutable: `id`, `createdBy`, `createdAt`.

**Success 200:** updated package detail.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 CONFLICT`, `422 BUSINESS_RULE_VIOLATION`.

## 8. DELETE `/packages/:id`

Soft-delete sets `deletedAt` and removes the package from public listings. Existing bookings retain a snapshot of the package details.

**Success 200**

```json
{
  "success": true,
  "message": "Package unpublished",
  "data": { "id": "65b1f2a4c9d4e13f8a7b2c11", "deleted": true }
}
```

**Errors:** `404 NOT_FOUND`, `409 CONFLICT` if active bookings exist (planned rule).

## 9. PATCH `/packages/:id/availability`

```json
{
  "isActive": true,
  "unavailableDates": ["2027-02-14", "2027-02-15"],
  "weeklyBlackout": [0]
}
```

`weeklyBlackout` uses 0 = Sunday through 6 = Saturday (planned convention). The service rejects dates before today and normalizes to UTC midnight.

**Success 200**

```json
{
  "success": true,
  "message": "Availability updated",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c11",
    "availability": {
      "isActive": true,
      "unavailableDates": ["2027-02-14", "2027-02-15"],
      "weeklyBlackout": [0]
    }
  }
}
```

## 10. POST `/packages/:id/images`

**Content-Type:** `multipart/form-data`.

| Field | Type | Notes |
| --- | --- | --- |
| `image` | file | Planned allowed types: `image/jpeg`, `image/png`, `image/webp`; max size configured. |
| `alt` | string | Optional accessible description. |
| `isPrimary` | boolean | Optional; defaults to `false`. |

**Success 201**

```json
{
  "success": true,
  "message": "Image uploaded",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c12",
    "url": "https://cdn.example.invalid/packages/wedding-feast-2.jpg",
    "alt": "Buffet arrangement",
    "isPrimary": false
  }
}
```

**Errors:** `400 VALIDATION_ERROR` (type/size), `404 NOT_FOUND`.

## 11. DELETE `/packages/:id/images/:imageId`

**Success 200**

```json
{
  "success": true,
  "message": "Image removed",
  "data": { "packageId": "65b1f2a4c9d4e13f8a7b2c11", "imageId": "65b1f2a4c9d4e13f8a7b2c12" }
}
```

If the removed image was primary, the service promotes another image.

## 12. Related documents

- [Package management feature](../features/package-management.md)
- [Category API](category-api.md)
- [Booking API](booking-api.md)
- [Schemas](../database/schemas.md)
- [Routes](../backend/routes.md)
