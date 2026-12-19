---
title: Manager API
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Manager API

> **Status: Design Specification — Planned.** No endpoints exist yet. Contracts follow [API overview](api-overview.md).

## 1. Base path and access

```text
/api/v1/manager
```

All endpoints require a Bearer token with role `MANAGER` or `ADMIN`. See [Role permissions](../security/role-permissions.md).

This module is read-oriented: mutations remain in the owning modules ([Booking API](booking-api.md), [Payment API](payment-api.md), [Package API](package-api.md)).

## 2. Endpoint summary

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/manager/dashboard` | KPI summary for a date range. |
| GET | `/manager/bookings` | Operations booking list. |
| GET | `/manager/bookings/:id` | Staff booking detail. |
| GET | `/manager/payments` | Operations payment list. |
| GET | `/manager/customers` | Customer directory. |
| GET | `/manager/customers/:id` | Customer detail with booking summary. |
| GET | `/manager/reports/revenue` | Revenue by period. |
| GET | `/manager/reports/packages` | Package performance. |

## 3. GET `/manager/dashboard`

**Query parameters**

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `from` | ISO date | Start of current month | Inclusive. |
| `to` | ISO date | Today | Inclusive. |

**Success 200**

```json
{
  "success": true,
  "message": "Dashboard summary",
  "data": {
    "range": {
      "from": "2026-12-01",
      "to": "2026-12-19"
    },
    "bookings": {
      "total": 128,
      "byStatus": {
        "PENDING": 12,
        "CONFIRMED": 46,
        "IN_PROGRESS": 8,
        "COMPLETED": 54,
        "CANCELLED": 6,
        "REJECTED": 2
      },
      "upcomingCount": 18
    },
    "revenue": {
      "currency": "BDT",
      "succeededMinor": 12500000,
      "refundedMinor": 450000,
      "netMinor": 12050000
    },
    "payments": {
      "succeeded": 110,
      "pending": 7,
      "failed": 4
    },
    "topPackages": [
      { "packageId": "65b1f2a4c9d4e13f8a7b2c11", "name": "Wedding Feast", "bookings": 24 }
    ]
  }
}
```

Aggregation logic is documented in [Aggregation](../database/aggregation.md).

## 4. GET `/manager/bookings`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `status` | enum | Booking status. |
| `paymentStatus` | enum | Payment status. |
| `managerId` | ObjectId | Assigned manager filter. |
| `from`, `to` | ISO date | Event date range. |
| `q` | string | Booking number, customer name, or event name. |
| `page`, `limit`, `sort`, `order` | Pagination | See [API overview](api-overview.md). |

**Success 200**

```json
{
  "success": true,
  "message": "Bookings retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c20",
      "bookingNumber": "CP-20261219-0001",
      "customer": { "id": "65b1f2a4c9d4e13f8a7b2c10", "name": "Ayesha Rahman" },
      "packageName": "Wedding Feast",
      "eventDate": "2027-01-15",
      "guestCount": 120,
      "status": "PENDING",
      "paymentStatus": "UNPAID",
      "totalMinor": 18000000,
      "currency": "BDT",
      "createdAt": "2026-12-19T10:30:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 128,
    "totalPages": 7,
    "hasNext": true,
    "hasPrev": false
  }
}
```

The response is a staff projection, not the full booking document. Full detail is available at `/manager/bookings/:id`.

## 5. GET `/manager/bookings/:id`

**Success 200**

```json
{
  "success": true,
  "message": "Booking retrieved",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c20",
    "bookingNumber": "CP-20261219-0001",
    "customer": {
      "id": "65b1f2a4c9d4e13f8a7b2c10",
      "name": "Ayesha Rahman",
      "email": "ayesha@example.com",
      "phone": "+8801712345678"
    },
    "package": {
      "id": "65b1f2a4c9d4e13f8a7b2c11",
      "name": "Wedding Feast",
      "slug": "wedding-feast"
    },
    "event": {
      "name": "Rahman Wedding",
      "type": "WEDDING",
      "date": "2027-01-15",
      "startTime": "18:00",
      "venue": "Grand Hall",
      "guestCount": 120,
      "notes": null
    },
    "status": "PENDING",
    "paymentStatus": "UNPAID",
    "totalMinor": 18000000,
    "currency": "BDT",
    "assignedManagerId": null,
    "timeline": []
  }
}
```

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 6. GET `/manager/payments`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `status` | enum | Payment status. |
| `provider` | enum | Configured provider identifier. |
| `method` | enum | `CARD`, `BANK_TRANSFER`, `CASH`. |
| `from`, `to` | ISO date | Creation range. |
| `page`, `limit`, `sort`, `order` | Pagination | Standard. |

**Success 200**

```json
{
  "success": true,
  "message": "Payments retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c30",
      "bookingId": "65b1f2a4c9d4e13f8a7b2c20",
      "customerName": "Ayesha Rahman",
      "amountMinor": 18000000,
      "currency": "BDT",
      "status": "SUCCEEDED",
      "provider": "STRIPE",
      "method": "CARD",
      "createdAt": "2026-12-19T11:00:00.000Z"
    }
  ],
  "meta": {}
}
```

`meta` follows the standard pagination shape. See [Payment API](payment-api.md).

## 7. GET `/manager/customers`

**Query parameters:** `q`, `status`, `page`, `limit`, `sort`, `order`.

**Success 200**

```json
{
  "success": true,
  "message": "Customers retrieved",
  "data": [
    {
      "id": "65b1f2a4c9d4e13f8a7b2c10",
      "name": "Ayesha Rahman",
      "email": "ayesha@example.com",
      "phone": "+8801712345678",
      "bookingCount": 3,
      "totalSpentMinor": 42500000,
      "currency": "BDT"
    }
  ],
  "meta": {}
}
```

## 8. GET `/manager/customers/:id`

**Success 200**

```json
{
  "success": true,
  "message": "Customer retrieved",
  "data": {
    "id": "65b1f2a4c9d4e13f8a7b2c10",
    "name": "Ayesha Rahman",
    "email": "ayesha@example.com",
    "phone": "+8801712345678",
    "address": {},
    "bookingSummary": {
      "total": 3,
      "completed": 2,
      "cancelled": 1
    },
    "paymentSummary": {
      "currency": "BDT",
      "paidMinor": 42500000,
      "refundedMinor": 0
    }
  }
}
```

**Errors:** `400 VALIDATION_ERROR`, `404 NOT_FOUND`.

## 9. GET `/manager/reports/revenue`

**Query parameters**

| Parameter | Type | Notes |
| --- | --- | --- |
| `from`, `to` | ISO date | Required for bounded reports. |
| `granularity` | enum | `day`, `week`, `month`. Default `month`. |
| `currency` | ISO 4217 | Defaults to configured currency. |

**Success 200**

```json
{
  "success": true,
  "message": "Revenue report",
  "data": {
    "currency": "BDT",
    "granularity": "month",
    "series": [
      { "period": "2026-12", "succeededMinor": 12500000, "refundedMinor": 450000, "netMinor": 12050000 }
    ],
    "totals": {
      "succeededMinor": 12500000,
      "refundedMinor": 450000,
      "netMinor": 12050000
    }
  }
}
```

## 10. GET `/manager/reports/packages`

**Query parameters:** `from`, `to`, `limit` (top N), `sort` (`bookings`, `revenue`).

**Success 200**

```json
{
  "success": true,
  "message": "Package performance report",
  "data": [
    {
      "packageId": "65b1f2a4c9d4e13f8a7b2c11",
      "name": "Wedding Feast",
      "bookings": 24,
      "completed": 18,
      "cancelled": 2,
      "revenueMinor": 15400000,
      "currency": "BDT"
    }
  ]
}
```

## 11. Error responses

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Invalid date range, sort, or id. |
| 401 | `UNAUTHENTICATED` | Missing access token. |
| 403 | `INSUFFICIENT_PERMISSION` | Caller is `CUSTOMER`. |
| 404 | `NOT_FOUND` | Unknown resource id. |

## 12. Related documents

- [Dashboard feature](../features/dashboard.md)
- [Aggregation](../database/aggregation.md)
- [Routes](../backend/routes.md)
- [Role permissions](../security/role-permissions.md)
