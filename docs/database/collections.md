---
title: Database Collections
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Database Collections

> **Status: Design Specification — Planned.** No MongoDB database or collections exist yet.

## 1. Database overview

MongoDB is planned as the single system of record. Mongoose models live in `api/src/database/models/`; queries are wrapped by repositories in `api/src/database/repositories/`.

Database name is configured by `MONGODB_DB_NAME`. Connection string is configured by `MONGODB_URI`; its value is never documented. See [Environment variables](../setup/environment-variables.md).

## 2. Collection inventory

| Collection | Owned by | Purpose | Approximate document shape |
| --- | --- | --- | --- |
| `users` | `user` module | Accounts, roles, profile, preferences. | One document per person. |
| `refresh_tokens` | `auth` module | Rotating refresh sessions and reuse detection. | One document per active/revoked session. |
| `categories` | `category` module | Package taxonomy with hierarchy and ordering. | One document per category. |
| `packages` | `package` module | Catering packages, pricing, availability, images. | One document per package. |
| `bookings` | `booking` module | Booking lifecycle, event details, pricing snapshot, timeline. | One document per booking. |
| `payments` | `payment` module | Checkout attempts, provider references, refunds. | One document per payment attempt. |
| `ai_conversations` | `ai` module | Chat history and context summaries. | One document per conversation. |
| `audit_logs` | Platform | Staff and security-relevant action history. | One document per audited action. |

## 3. Collection status

| Collection | Status |
| --- | --- |
| `users` | Planned |
| `refresh_tokens` | Planned |
| `categories` | Planned |
| `packages` | Planned |
| `bookings` | Planned |
| `payments` | Planned |
| `ai_conversations` | Planned |
| `audit_logs` | Planned |

No collection has been created. All field lists in [Schemas](schemas.md) are design specifications.

## 4. Purposes and lifecycle

### 4.1 `users`

- Stores authentication identity and profile data.
- `passwordHash` is stored with `select: false` so it is excluded by default.
- Soft delete via `deletedAt`; documents are not physically removed in normal flows.
- Role changes require session revocation.

### 4.2 `refresh_tokens`

- Stores a SHA-256 hash of the refresh token, never the token itself.
- `revokedAt` and `replacedBy` enable rotation and reuse detection.
- TTL index planned on `expiresAt` for automatic cleanup.

### 4.3 `categories`

- Supports optional parent hierarchy via `parentId`.
- Unique `slug` provides stable public URLs.
- `isActive` controls public visibility.
- Soft delete is blocked while active packages reference the category.

### 4.4 `packages`

- Stores catalog content and pricing rules.
- `availability` includes blackout dates and weekly exclusions.
- `images` is an embedded subdocument array with a primary flag.
- `rating` is a denormalized aggregate; no review collection is planned.

### 4.5 `bookings`

- Stores the authoritative booking state and immutable `timeline`.
- `packageSnapshot` preserves the package name/price at booking time.
- `pricing` is server-computed and never client-supplied.
- Soft delete is planned for administrative cleanup; normal cancellation uses `status`.

### 4.6 `payments`

- Stores one document per checkout attempt.
- `idempotencyKey` is unique per user/endpoint scope.
- `refunds` is an embedded array; partial refunds append entries.
- Provider event ids are deduplicated by a planned `processedEvents` substructure or separate audit record; exact placement is a **Design Decision pending** (see [Aggregation](aggregation.md) notes).

### 4.7 `ai_conversations`

- Stores sanitized chat messages for continuity.
- `contextSnapshot` captures the catalog context used for an answer.
- Retention period is **Unknown / Unavailable** and must be agreed before launch.

### 4.8 `audit_logs`

- Append-only log of staff and security actions.
- Never updated or deleted in normal flows.
- Retention period is **Unknown / Unavailable**.

## 5. Access patterns

| Collection | Frequent reads | Frequent writes |
| --- | --- | --- |
| `users` | By email (login), by id (profile), paginated by role/status | Profile updates, role/status changes |
| `refresh_tokens` | By `tokenHash`, by `userId` | Insert on login/refresh, update on revoke |
| `categories` | By `slug`, list sorted by `sortOrder` | CRUD by staff |
| `packages` | Public list filters, by `slug`, by `categoryId` | CRUD by staff, availability updates |
| `bookings` | By `customerId`, by `status` + `event.date`, by `bookingNumber` | Create, status transitions, timeline append |
| `payments` | By `bookingId`, by `providerRef`, by `status` | Insert, webhook updates, refunds |
| `ai_conversations` | By `userId`, by id | Message append |
| `audit_logs` | By `actorId`, by `resource`, by date range | Insert only |

Indexes supporting these patterns are specified in [Schemas](schemas.md).

## 6. Naming conventions

- Collection names are lowercase plural (`bookings`, not `Booking`).
- Model names are PascalCase singular (`Booking`).
- Repository files are lowercase plural (`bookings.repository.ts`).
- Field names are `camelCase`.
- Timestamps use `createdAt` / `updatedAt`; soft delete uses `deletedAt`.
- Monetary fields end in `Minor`.
- Identifier fields end in `Id` when they reference another collection.

## 7. Related documents

- [Schemas](schemas.md)
- [Relationships](relationships.md)
- [Aggregation](aggregation.md)
- [Backend folder structure](../backend/folder-structure.md)
