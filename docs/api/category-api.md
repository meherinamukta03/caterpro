---
title: Category API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Category API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path

```text
/api/v1/categories
```

## 2. Category shape (planned)

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c01",
  "name": "Wedding",
  "slug": "wedding",
  "description": "Wedding catering packages.",
  "imageUrl": null,
  "icon": "heart",
  "parentId": null,
  "isActive": true,
  "sortOrder": 1,
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-19T10:30:00.000Z"
}
```

`deletedAt` is internal and never returned. See [Schemas](../database/schemas.md).

## 3. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| GET | `/categories` | Public | List active categories. |
| GET | `/categories/:slug` | Public | Category detail. |
| POST | `/categories` | `MANAGER`, `ADMIN` | Create a category. |
| PATCH | `/categories/:id` | `MANAGER`, `ADMIN` | Update a category. |
| DELETE | `/categories/:id` | `MANAGER`, `ADMIN` | Soft-delete a category. |
| PATCH | `/categories/:id/active` | `MANAGER`, `ADMIN` | Toggle active state. |

## 4. GET `/categories`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `includeInactive` | boolean | Staff only; public callers always see active only. |
| `parentId` | ObjectId or `null` | Filter by parent; `null` selects root categories. |
| `page`, `limit`, `sort`, `order` | Pagination | Default sort `sortOrder` ascending. |

**Success 200**

```json
{
  "success": true,
  "message": "Categories retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c01",
      "name": "Wedding",
      "slug": "wedding",
      "description": "Wedding catering packages.",
      "imageUrl": null,
      "icon": "heart",
      "parentId": null,
      "isActive": true,
      "sortOrder": 1
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 6,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

## 5. GET `/categories/:slug`

**Success 200**

```json
{
  "success": true,
  "message": "Category retrieved",
  "data": {}
}
```

`data` is the full category shape. Public callers receive `404 NOT_FOUND` for inactive categories.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 6. POST `/categories`

**Auth:** `MANAGER`, `ADMIN`.

```json
{
  "name": "Corporate Events",
  "description": "Corporate and office catering.",
  "imageUrl": null,
  "icon": "briefcase",
  "parentId": null,
  "isActive": true,
  "sortOrder": 2
}
```

Rules:

- `name` is required, 2–80 characters.
- `slug` is generated server-side and unique.
- `parentId`, when supplied, must reference an existing category.
- Cycles in the parent hierarchy are rejected with `BUSINESS_RULE_VIOLATION`.

**Success 201:** full category shape.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid fields. |
| 409 | `CONFLICT` | Duplicate slug. |
| 422 | `BUSINESS_RULE_VIOLATION` | Parent cycle. |

## 7. PATCH `/categories/:id`

Partial update of `name`, `description`, `imageUrl`, `icon`, `parentId`, `sortOrder`. Changing `name` does not automatically change `slug`.

**Success 200:** updated category shape.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 CONFLICT`, `422 BUSINESS_RULE_VIOLATION`.

## 8. DELETE `/categories/:id`

Soft-delete sets `deletedAt`. The service rejects deletion when active packages still reference the category.

**Success 200**

```json
{
  "success": true,
  "message": "Category deleted",
  "data": { "id": "65b1f2a4c9d4e13f8a7b2c01", "deleted": true }
}
```

**Errors:** `404 NOT_FOUND`, `409 CONFLICT` (category still in use).

## 9. PATCH `/categories/:id/active`

```json
{ "isActive": false }
```

**Success 200**

```json
{
  "success": true,
  "message": "Category visibility updated",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c01",
    "isActive": false
  }
}
```

Deactivating a category hides it and its packages from public catalog queries. Existing bookings are unaffected.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 10. Related documents

- [Package API](package-api.md)
- [Package management feature](../features/package-management.md)
- [Schemas](../database/schemas.md)
- [Routes](../backend/routes.md)
