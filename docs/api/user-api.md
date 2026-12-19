---
title: User API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# User API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path

```text
/api/v1/users
```

## 2. User detail shape (planned)

```json
{
  "id": "65b1f2a4c9d4e13f8a7b2c10",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "phone": "+8801712345678",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "avatarUrl": null,
  "address": {
    "line1": "12 Green Road",
    "line2": null,
    "city": "Dhaka",
    "state": null,
    "postalCode": "1205",
    "country": "BD"
  },
  "preferences": {
    "currency": "BDT",
    "locale": "en-BD",
    "notifications": { "email": true, "sms": false }
  },
  "emailVerifiedAt": null,
  "lastLoginAt": "2026-12-19T10:30:00.000Z",
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-19T10:30:00.000Z"
}
```

Fields `passwordHash`, `deletedAt`, and internal verification/reset token fields are never returned. See [Schemas](../database/schemas.md).

## 3. Endpoint summary

| Method | Path | Auth / roles | Purpose |
| --- | --- | --- | --- |
| GET | `/users/me` | Bearer | Get own profile. |
| PATCH | `/users/me` | Bearer | Update own profile. |
| GET | `/users` | `ADMIN` | List users. |
| GET | `/users/:id` | `ADMIN` | Get a user by id. |
| PATCH | `/users/:id` | `ADMIN` | Update a user. |
| DELETE | `/users/:id` | `ADMIN` | Soft-delete a user. |
| PATCH | `/users/:id/role` | `ADMIN` | Change role. |
| PATCH | `/users/:id/status` | `ADMIN` | Activate or suspend. |

## 4. GET `/users/me`

**Success 200**

```json
{
  "success": true,
  "message": "Profile retrieved",
  "data": {}
}
```

`data` is the User detail shape above.

## 5. PATCH `/users/me`

Allowed fields: `name`, `phone`, `avatarUrl`, `address`, `preferences`.

```json
{
  "name": "Ayesha Rahman",
  "phone": "+8801712345678",
  "preferences": {
    "currency": "BDT",
    "locale": "en-BD",
    "notifications": { "email": true, "sms": true }
  }
}
```

**Success 200**

```json
{
  "success": true,
  "message": "Profile updated",
  "data": {}
}
```

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid field or unsupported key. |
| 403 | `FORBIDDEN` | Attempt to update `role`, `status`, `email`, or `passwordHash`. |

Email changes are **Planned / Unspecified** and not part of this contract.

## 6. GET `/users`

**Auth:** `ADMIN`.

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `role` | enum | `CUSTOMER`, `MANAGER`, `ADMIN`. |
| `status` | enum | `ACTIVE`, `SUSPENDED`. |
| `q` | string | Matches name or email. |
| `page`, `limit`, `sort`, `order` | Pagination | See [API overview](api-overview.md). |

Example: `GET /api/v1/users?role=CUSTOMER&status=ACTIVE&page=1&limit=20`

**Success 200**

```json
{
  "success": true,
  "message": "Users retrieved",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

`data` contains User detail shapes.

## 7. GET `/users/:id`

**Auth:** `ADMIN`. `:id` is a 24-character hex ObjectId.

**Success 200:** User detail shape.

**Errors:** `400 VALIDATION_ERROR` (malformed id), `404 NOT_FOUND`.

## 8. PATCH `/users/:id`

**Auth:** `ADMIN`.

Allowed fields: `name`, `phone`, `avatarUrl`, `address`, `preferences`. Role, status, email, and password are changed through dedicated flows.

**Success 200:** updated User detail shape.

**Errors:** `400 VALIDATION_ERROR`, `403 FORBIDDEN` for disallowed fields, `404 NOT_FOUND`.

## 9. DELETE `/users/:id`

**Auth:** `ADMIN`.

Soft-delete sets `deletedAt` and revokes all refresh sessions. Existing bookings keep their `customerId` reference.

**Success 200**

```json
{
  "success": true,
  "message": "User deleted",
  "data": { "id": "65b1f2a4c9d4e13f8a7b2c10", "deleted": true }
}
```

**Errors:** `404 NOT_FOUND`, `409 CONFLICT` if the user has active bookings (planned rule; confirm against requirements).

## 10. PATCH `/users/:id/role`

**Auth:** `ADMIN`.

```json
{ "role": "MANAGER" }
```

**Success 200**

```json
{
  "success": true,
  "message": "Role updated",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "role": "MANAGER"
  }
}
```

Effects: writes an `audit_logs` entry and revokes refresh sessions for the user. See [Role permissions](../security/role-permissions.md).

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 11. PATCH `/users/:id/status`

**Auth:** `ADMIN`.

```json
{ "status": "SUSPENDED" }
```

**Success 200**

```json
{
  "success": true,
  "message": "Status updated",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "status": "SUSPENDED"
  }
}
```

Suspension revokes refresh sessions; subsequent access tokens are rejected when the service checks account status.

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 12. Consistency notes

- Ownership is enforced by the service for self routes; `/users/:id` routes are admin-only.
- Page responses never include `passwordHash` or token fields.
- All timestamps are ISO 8601 UTC strings.

## 13. Related documents

- [API overview](api-overview.md)
- [Authentication API](authentication-api.md)
- [Manager API](manager-api.md)
- [Role permissions](../security/role-permissions.md)
- [Schemas](../database/schemas.md)
