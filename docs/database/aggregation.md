---
title: Database Aggregation Pipelines
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Database Aggregation Pipelines

> **Status: Design Specification — Planned.** No pipelines exist yet. These are intended query designs.

## 1. Purpose

Aggregation pipelines support manager dashboards, reports, customer directories, and AI context retrieval. Pipelines live in repositories or read-model builders, not in controllers. See [Backend architecture](../backend/architecture.md).

## 2. Common conventions

- All date filters use UTC boundaries computed by the service.
- Soft-deleted documents are excluded with `{ deletedAt: null }`.
- Paginated pipelines end with `$sort`, `$skip`, and `$limit`.
- Counts for pagination come from a companion `$count` pipeline or from `meta.total` computed by the repository.
- Numeric fields ending in `Minor` are summed as integers.

## 3. Manager dashboard KPIs

Used by `GET /api/v1/manager/dashboard`.

```js
// Planned: db.bookings.aggregate
[
  { $match: {
      deletedAt: null,
      'event.date': { $gte: fromDate, $lte: toDate },
  } },
  { $group: {
      _id: '$status',
      count: { $sum: 1 },
  } },
  { $sort: { _id: 1 } },
]
```

Upcoming booking count:

```js
// Planned: db.bookings.aggregate
[
  { $match: {
      deletedAt: null,
      'event.date': { $gte: today },
      status: { $in: ['CONFIRMED', 'IN_PROGRESS'] },
  } },
  { $count: 'upcomingCount' },
]
```

Revenue totals:

```js
// Planned: db.payments.aggregate
[
  { $match: {
      status: { $in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] },
      createdAt: { $gte: fromDate, $lte: toDate },
  } },
  { $group: {
      _id: null,
      succeededMinor: { $sum: '$amountMinor' },
      refundedMinor: { $sum: { $sum: '$refunds.amountMinor' } },
      count: { $sum: 1 },
  } },
  {
    $project: {
      _id: 0,
      succeededMinor: 1,
      refundedMinor: 1,
      count: 1,
      netMinor: { $subtract: ['$succeededMinor', '$refundedMinor'] },
    },
  },
]
```

Note: `$sum: { $sum: '$refunds.amountMinor' }` uses the accumulator form for summing an array expression. Validate against the deployed MongoDB version during implementation.

## 4. Revenue report by period

Used by `GET /api/v1/manager/reports/revenue`.

```js
// Planned: db.payments.aggregate; granularity = 'month'
[
  { $match: { status: 'SUCCEEDED', createdAt: { $gte: fromDate, $lte: toDate } } },
  { $group: {
      _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
      succeededMinor: { $sum: '$amountMinor' },
  } },
  { $sort: { _id: 1 } },
  { $project: {
      _id: 0,
      period: '$_id',
      succeededMinor: 1,
  } },
]
```

For `day`, use `%Y-%m-%d`; for `week`, use `$isoWeek` (MongoDB 5+) or a projected ISO week string. The chosen format must match the `granularity` parameter.

## 5. Package performance

Used by `GET /api/v1/manager/reports/packages`.

```js
// Planned: db.bookings.aggregate
[
  { $match: {
      deletedAt: null,
      'event.date': { $gte: fromDate, $lte: toDate },
  } },
  { $group: {
      _id: '$packageId',
      bookings: { $sum: 1 },
      completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
      cancelled: { $sum: { $cond: [{ $eq: ['$status', 'CANCELLED'] }, 1, 0] } },
      revenueMinor: { $sum: '$pricing.totalMinor' },
  } },
  { $lookup: {
      from: 'packages',
      localField: '_id',
      foreignField: '_id',
      as: 'package',
  } },
  { $unwind: { path: '$package', preserveNullAndEmptyArrays: true } },
  { $sort: { revenueMinor: -1 } },
  { $limit: topN },
  { $project: {
      _id: 0,
      packageId: '$_id',
      name: '$package.name',
      bookings: 1,
      completed: 1,
      cancelled: 1,
      revenueMinor: 1,
  } },
]
```

## 6. Manager booking list

```js
// Planned: db.bookings.aggregate
[
  { $match: filter },
  { $sort: { 'event.date': -1, createdAt: -1 } },
  { $skip: (page - 1) * limit },
  { $limit: limit },
  { $lookup: {
      from: 'users',
      localField: 'customerId',
      foreignField: '_id',
      as: 'customer',
  } },
  { $lookup: {
      from: 'packages',
      localField: 'packageId',
      foreignField: '_id',
      as: 'package',
  } },
  { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
  { $unwind: { path: '$package', preserveNullAndEmptyArrays: true } },
  { $project: {
      bookingNumber: 1,
      customerName: '$customer.name',
      packageName: '$package.name',
      eventDate: '$event.date',
      status: 1,
      paymentStatus: 1,
      totalMinor: '$pricing.totalMinor',
      currency: '$pricing.currency',
  } },
]
```

The equivalent non-paginated `$count` pipeline supplies `meta.total`.

## 7. Customer directory

Used by `GET /api/v1/manager/customers`.

```js
// Planned: db.users.aggregate
[
  { $match: { role: 'CUSTOMER', deletedAt: null } },
  { $lookup: {
      from: 'bookings',
      localField: '_id',
      foreignField: 'customerId',
      as: 'bookings',
      pipeline: [{ $match: { deletedAt: null } }],
  } },
  { $lookup: {
      from: 'payments',
      localField: '_id',
      foreignField: 'customerId',
      as: 'payments',
      pipeline: [{ $match: { status: 'SUCCEEDED' } }],
  } },
  { $project: {
      name: 1,
      email: 1,
      phone: 1,
      bookingCount: { $size: '$bookings' },
      totalSpentMinor: { $sum: '$payments.amountMinor' },
  } },
  { $sort: { totalSpentMinor: -1 } },
]
```

## 8. AI recommendation candidates

Used by `POST /api/v1/ai/recommendations` to build constrained context before calling the AI provider.

```js
// Planned: db.packages.aggregate
[
  { $match: {
      deletedAt: null,
      'availability.isActive': true,
      'capacity.minGuests': { $lte: guestCount },
      'capacity.maxGuests': { $gte: guestCount },
      'serviceAreas': city,
  } },
  { $addFields: {
      budgetFit: {
        $cond: [
          { $lte: ['$basePriceMinor', budgetMinor] },
          1,
          { $divide: [budgetMinor, { $ifNull: ['$basePriceMinor', 1] }] },
        ],
      },
  } },
  { $sort: { 'rating.average': -1, 'rating.count': -1, budgetFit: -1 } },
  { $limit: 10 },
  { $project: {
      name: 1,
      slug: 1,
      summary: 1,
      basePriceMinor: 1,
      currency: 1,
      tags: 1,
      rating: 1,
  } },
]
```

The provider receives only this projection. The service validates that any returned `packageId` is present in the candidate set. See [AI assistant](../features/ai-assistant.md).

## 9. Performance notes

| Pipeline | Supporting indexes |
| --- | --- |
| Dashboard bookings | `{ status: 1, 'event.date': 1 }`, `{ deletedAt: 1 }` |
| Revenue report | `{ status: 1, createdAt: 1 }` |
| Package performance | `{ packageId: 1, 'event.date': 1 }` |
| Manager booking list | `{ status: 1, 'event.date': 1 }`, `{ customerId: 1, createdAt: -1 }` |
| Customer directory | `{ role: 1, status: 1 }`, bookings `{ customerId: 1 }`, payments `{ customerId: 1 }` |
| AI candidates | `{ 'capacity.minGuests': 1, 'capacity.maxGuests': 1 }`, `{ serviceAreas: 1 }`, `{ tags: 1 }` |

Use `$match` as early as possible, avoid `$lookup` before pagination, and verify pipelines with `explain('executionStats')` during implementation.

## 10. Open design decisions

| Item | Status |
| --- | --- |
| Storage location for processed webhook event ids | Unknown / Unavailable; embedded `payments.processedEvents` vs separate collection. |
| Whether `packages.rating` is ever written | Planned only; no review collection is in scope. |
| Materialized dashboard summaries | Planned optimization if aggregation latency exceeds targets. |
| Timezone handling for weekly blackout | UTC planned; local-time conversion must be confirmed. |

## 11. Related documents

- [Collections](collections.md)
- [Schemas](schemas.md)
- [Relationships](relationships.md)
- [Manager API](../api/manager-api.md)
