# CaterPro Web

> **Status: Frontend architecture scaffold.** Routes, boundaries, types, and configuration placeholders are present, but no application features are implemented yet.

This directory contains the planned Next.js App Router client for the CaterPro catering service management platform.

## Architecture boundaries

- `src/app/`: route files, layouts, and Next.js route handlers.
- `src/components/`: reusable presentation components grouped by area.
- `src/features/`: feature-owned components, hooks, schemas, types, and logic.
- `src/services/`: backend API communication modules.
- `src/hooks/`: shared React hooks.
- `src/lib/`: Axios instance, Better Auth client, and shared configuration.
- `src/providers/`: global context and application providers.
- `src/types/`: shared TypeScript types.
- `src/constants/`: roles, routes, statuses, and shared constants.
- `src/utils/`: framework-independent helper functions.
- `src/styles/`: additional styling resources.
- `public/`: static assets.

## Assignment rules encoded here

- Admin, Catering Manager, and Customer dashboard areas are separated.
- Packages support CRUD and embedded menu item data; there is no menu module or menu route.
- Bookings support customer creation and event progress tracking.
- Payments are full payments after event completion; payment history and transaction monitoring are supported.
- Managers cannot manually mark payments as paid.
- Booking status and payment status are separate concepts and separate constants.
- Package discovery supports search, category filtering, price filtering, sorting, and pagination.
- Reviews, notifications, analytics/charts, the CaterPro Assistant AI chatbot, Better Auth, and role-based access have dedicated feature boundaries.

## Local setup (for future implementation)

```bash
npm install
cp .env.example .env.local
npm run dev
```

Do not commit `.env.local` or any secret value.
