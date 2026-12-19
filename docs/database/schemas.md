---
title: Database Schemas
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Database Schemas

> **Status: Design Specification — Planned.** No Mongoose models exist yet. All fields and indexes below are planned.

## 1. Global field conventions

| Convention | Rule |
| --- | --- |
| Identifier | `_id: ObjectId`, exposed publicly as `id` (24-character lowercase hex). |
| Timestamps | `createdAt`, `updatedAt` as BSON dates; ISO 8601 UTC in JSON. |
| Soft delete | `deletedAt: Date | null` where applicable. |
| Money | Non-negative integer minor units in fields ending `Minor`. |
| Currency | Uppercase ISO 4217 code, e.g. `BDT`. |
| Enums | Uppercase string constants defined in `api/src/constants/domain-status.ts`. |
| References | `ObjectId` fields ending in `Id` with documented target collection. |
| Unknown values | Represented as `null`, not empty strings. |

## 2. `users`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `name` | string | Yes | 2–80 chars, trimmed. |
| `email` | string | Yes | Lowercase, unique, valid format. |
| `passwordHash` | string | Yes | bcrypt hash; `select: false`. |
| `phone` | string | No | E.164-style. |
| `role` | enum | Yes | `CUSTOMER`, `MANAGER`, `ADMIN`; default `CUSTOMER`. |
| `status` | enum | Yes | `ACTIVE`, `SUSPENDED`; default `ACTIVE`. |
| `emailVerifiedAt` | Date | No | Null until verified. |
| `avatarUrl` | string | No | Valid URL. |
| `address` | object | No | See below. |
| `preferences` | object | Yes | Defaults below. |
| `lastLoginAt` | Date | No | Set on successful login. |
| `passwordResetTokenHash` | string | No | Internal; `select: false`. |
| `passwordResetExpiresAt` | Date | No | Internal. |
| `emailVerifyTokenHash` | string | No | Internal; `select: false`. |
| `emailVerifyExpiresAt` | Date | No | Internal. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic timestamps. |
| `deletedAt` | Date | No | Soft delete marker. |

`address` subdocument:

| Field | Type | Required |
| --- | --- | --- |
| `line1` | string | Yes |
| `line2` | string | No |
| `city` | string | Yes |
| `state` | string | No |
| `postalCode` | string | No |
| `country` | string | Yes (ISO 3166-1 alpha-2 planned) |

`preferences` object:

| Field | Type | Default |
| --- | --- | --- |
| `currency` | string | Configured `DEFAULT_CURRENCY`. |
| `locale` | string | `en-BD` illustrative. |
| `notifications.email` | boolean | `true` |
| `notifications.sms` | boolean | `false` |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ email: 1 }` | Unique | Login and duplicate prevention. |
| `{ role: 1, status: 1 }` | Normal | Admin filters. |
| `{ createdAt: -1 }` | Normal | Newest users. |
| `{ deletedAt: 1 }` | Sparse | Exclude soft-deleted users cheaply. |

Example (sanitized):

```json
{
  "_id": "65b1f2a4c9d4e13f8a7b2c10",
  "name": "Ayesha Rahman",
  "email": "ayesha@example.com",
  "phone": "+8801712345678",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "preferences": {
    "currency": "BDT",
    "locale": "en-BD",
    "notifications": { "email": true, "sms": false }
  },
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-19T10:30:00.000Z",
  "deletedAt": null
}
```

## 3. `refresh_tokens`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `userId` | ObjectId ref `users` | Yes | Owner. |
| `tokenHash` | string | Yes | SHA-256 hash; unique. |
| `sessionId` | string | Yes | UUID carried in access token `sid`. |
| `familyId` | string | Yes | Groups rotated tokens for reuse detection. |
| `expiresAt` | Date | Yes | TTL target. |
| `revokedAt` | Date | No | Set on logout/rotation/invalidation. |
| `replacedBy` | string | No | Hash of the successor token. |
| `userAgent` | string | No | Sanitized, length-bounded. |
| `ip` | string | No | From request metadata. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ tokenHash: 1 }` | Unique | Fast lookup and rotation. |
| `{ userId: 1, revokedAt: 1 }` | Normal | Session listing/revocation. |
| `{ familyId: 1 }` | Normal | Reuse detection. |
| `{ expiresAt: 1 }` | TTL (`expireAfterSeconds: 0`) | Automatic cleanup. |

## 4. `categories`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `name` | string | Yes | 2–80 chars. |
| `slug` | string | Yes | Unique, generated from `name`. |
| `description` | string | No | Max length planned 500. |
| `imageUrl` | string | No | Valid URL. |
| `icon` | string | No | Icon identifier from configured set. |
| `parentId` | ObjectId ref `categories` | No | Hierarchy; null for roots. |
| `isActive` | boolean | Yes | Default `true`. |
| `sortOrder` | integer | Yes | Default 0. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |
| `deletedAt` | Date | No | Soft delete. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ slug: 1 }` | Unique | Public detail lookup. |
| `{ parentId: 1, sortOrder: 1 }` | Normal | Hierarchical listing. |
| `{ isActive: 1, sortOrder: 1 }` | Normal | Public catalog filter. |
| `{ deletedAt: 1 }` | Sparse | Soft-delete filtering. |

## 5. `packages`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `categoryId` | ObjectId ref `categories` | Yes | Must exist and be active for publishing. |
| `name` | string | Yes | 2–120 chars. |
| `slug` | string | Yes | Unique. |
| `summary` | string | Yes | 10–300 chars. |
| `description` | string | No | Long-form. |
| `basePriceMinor` | integer | Yes | ≥ 0. |
| `currency` | string | Yes | ISO 4217. |
| `pricing` | object | Yes | See below. |
| `inclusions` | string[] | Yes | May be empty. |
| `exclusions` | string[] | Yes | May be empty. |
| `menus` | object[] | No | `{ title: string, items: string[] }`. |
| `images` | object[] | Yes | See below; at least one planned for publishing. |
| `capacity` | object | Yes | `{ minGuests, maxGuests }`, integers, min ≤ max. |
| `leadTimeHours` | integer | Yes | ≥ 0. |
| `durationHours` | integer | No | > 0 when present. |
| `serviceAreas` | string[] | Yes | City/area labels. |
| `tags` | string[] | Yes | Lowercase labels. |
| `availability` | object | Yes | See below. |
| `rating` | object | Yes | `{ average: number, count: integer }`; denormalized. |
| `createdBy` | ObjectId ref `users` | Yes | Staff author. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |
| `deletedAt` | Date | No | Soft delete/unpublish. |

`pricing` object:

| Field | Type | Notes |
| --- | --- | --- |
| `type` | enum | `FIXED`, `PER_PERSON`. |
| `minGuests` | integer | Optional; aligns with `capacity`. |
| `maxGuests` | integer | Optional; aligns with `capacity`. |
| `extraGuestPriceMinor` | integer | Optional; ≥ 0; used with `PER_PERSON`. |

`images` subdocument:

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Public image id. |
| `url` | string | Valid URL. |
| `alt` | string | Optional accessible text. |
| `isPrimary` | boolean | At most one true per package. |

`availability` object:

| Field | Type | Notes |
| --- | --- | --- |
| `isActive` | boolean | Default true. |
| `unavailableDates` | Date[] | Normalized to UTC midnight. |
| `weeklyBlackout` | integer[] | 0 = Sunday … 6 = Saturday. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ slug: 1 }` | Unique | Detail lookup. |
| `{ categoryId: 1, availability.isActive: 1, deletedAt: 1 }` | Normal | Catalog filter. |
| `{ basePriceMinor: 1 }` | Normal | Price range filter. |
| `{ tags: 1 }` | Multikey | Tag filter. |
| `{ name: 'text', summary: 'text', tags: 'text' }` | Text | `q` search. |
| `{ createdAt: -1 }` | Normal | Newest sort. |

## 6. `bookings`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `bookingNumber` | string | Yes | Unique, `CP-YYYYMMDD-####` illustrative. |
| `customerId` | ObjectId ref `users` | Yes | Owner. |
| `packageId` | ObjectId ref `packages` | Yes | Source package. |
| `packageSnapshot` | object | Yes | `{ name, basePriceMinor, currency }`. |
| `event` | object | Yes | See below. |
| `pricing` | object | Yes | See below. |
| `status` | enum | Yes | `DRAFT`, `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `REJECTED`. |
| `paymentStatus` | enum | Yes | `UNPAID`, `PARTIAL`, `PAID`, `REFUNDED`, `FAILED`. |
| `paymentId` | ObjectId ref `payments` | No | Latest successful payment. |
| `assignedManagerId` | ObjectId ref `users` | No | Staff owner. |
| `contact` | object | Yes | `{ name, email, phone }`. |
| `timeline` | object[] | Yes | `{ status, at, by, note }`; append-only. |
| `cancellation` | object | No | `{ reason, cancelledAt, cancelledBy, refundAmountMinor }`. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |
| `deletedAt` | Date | No | Administrative soft delete. |

`event` object:

| Field | Type | Required |
| --- | --- | --- |
| `name` | string | Yes |
| `type` | enum | Yes: `WEDDING`, `CORPORATE`, `BIRTHDAY`, `OTHER` |
| `date` | Date | Yes (UTC-normalized) |
| `startTime` | string `HH:mm` | Yes |
| `endTime` | string `HH:mm` | No |
| `venue` | string | Yes |
| `address` | object | No (same shape as user address) |
| `guestCount` | integer | Yes, > 0 |
| `notes` | string | No |

`pricing` object:

| Field | Type | Notes |
| --- | --- | --- |
| `currency` | string | ISO 4217. |
| `unitPriceMinor` | integer | ≥ 0. |
| `quantity` | integer | Derived from guest count for `PER_PERSON`. |
| `subtotalMinor` | integer | `unitPriceMinor * quantity`. |
| `discountMinor` | integer | ≥ 0; default 0. |
| `taxMinor` | integer | ≥ 0; default 0. |
| `serviceFeeMinor` | integer | ≥ 0; default 0. |
| `totalMinor` | integer | Server-computed total. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ bookingNumber: 1 }` | Unique | Lookup and display. |
| `{ customerId: 1, createdAt: -1 }` | Normal | Customer booking list. |
| `{ packageId: 1, 'event.date': 1 }` | Normal | Package scheduling. |
| `{ status: 1, 'event.date': 1 }` | Normal | Manager filters. |
| `{ assignedManagerId: 1, status: 1 }` | Normal | Staff workload. |
| `{ deletedAt: 1 }` | Sparse | Soft-delete filtering. |

## 7. `payments`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `bookingId` | ObjectId ref `bookings` | Yes | Associated booking. |
| `customerId` | ObjectId ref `users` | Yes | Denormalized for ownership checks. |
| `provider` | enum | Yes | Configured provider identifiers. |
| `providerRef` | string | No | Provider session/payment id. |
| `amountMinor` | integer | Yes | > 0, server-computed. |
| `currency` | string | Yes | ISO 4217. |
| `status` | enum | Yes | `INITIATED`, `PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`. |
| `method` | enum | No | `CARD`, `BANK_TRANSFER`, `CASH`. |
| `checkoutUrl` | string | No | Provider-hosted URL. |
| `paidAt` | Date | No | Set on success event. |
| `failureReason` | string | No | Sanitized provider reason. |
| `refunds` | object[] | Yes | Default empty; see below. |
| `idempotencyKeyHash` | string | No | Unique when present. |
| `metadata` | object | Yes | String key/value map, bounded size. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |

`refunds` subdocument:

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Generated. |
| `amountMinor` | integer | > 0. |
| `reason` | string | Optional. |
| `providerRef` | string | Provider refund id. |
| `createdBy` | ObjectId ref `users` | Staff actor. |
| `createdAt` | Date | Automatic. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ bookingId: 1, createdAt: -1 }` | Normal | Booking payment history. |
| `{ provider: 1, providerRef: 1 }` | Sparse unique | Webhook lookup. |
| `{ idempotencyKeyHash: 1 }` | Sparse unique | Replay protection. |
| `{ customerId: 1, createdAt: -1 }` | Normal | Customer payment list. |
| `{ status: 1, createdAt: 1 }` | Normal | Reconciliation scan. |

## 8. `ai_conversations`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `userId` | ObjectId ref `users` | Yes | Owner. |
| `bookingId` | ObjectId ref `bookings` | No | Optional context. |
| `title` | string | No | Generated from first message. |
| `messages` | object[] | Yes | `{ role, content, createdAt }`. |
| `contextSnapshot` | object | No | Sanitized context used for last answer. |
| `tokensUsed` | integer | No | Aggregated provider usage. |
| `createdAt` / `updatedAt` | Date | Yes | Automatic. |

`messages.role` enum: `system`, `user`, `assistant`.

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ userId: 1, updatedAt: -1 }` | Normal | Conversation list. |
| `{ bookingId: 1 }` | Sparse | Booking-linked context. |

## 9. `audit_logs`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Yes | Generated. |
| `actorId` | ObjectId ref `users` | No | Null for system events. |
| `actorRole` | enum | No | Role snapshot at action time. |
| `action` | string | Yes | e.g. `booking.confirmed`, `user.role.changed`. |
| `resource` | string | Yes | e.g. `booking`, `user`, `payment`. |
| `resourceId` | string | No | Identifier or booking number. |
| `changes` | object | No | Safe before/after values; no secrets. |
| `ip` | string | No | Request IP. |
| `userAgent` | string | No | Length-bounded. |
| `createdAt` | Date | Yes | Automatic; append-only. |

Indexes:

| Index | Type | Purpose |
| --- | --- | --- |
| `{ actorId: 1, createdAt: -1 }` | Normal | Actor history. |
| `{ resource: 1, resourceId: 1 }` | Normal | Resource history. |
| `{ createdAt: -1 }` | Normal | Timeline. |

## 10. Validation responsibilities

| Layer | Validates |
| --- | --- |
| Zod validator | Shape, types, lengths, enums, id format. |
| Mongoose schema | Storage-level types, defaults, unique indexes. |
| Service | Cross-field rules, state transitions, availability, capacity. |
| Database indexes | Uniqueness and query support. |

Application validation is authoritative; MongoDB constraints are a second line of defense.

## 11. Related documents

- [Collections](collections.md)
- [Relationships](relationships.md)
- [Aggregation](aggregation.md)
- [API overview](../api/api-overview.md)
