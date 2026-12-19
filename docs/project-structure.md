---
title: Project Structure
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Project Structure

> **Status: Design Specification — Planned.** Only `docs/` exists today. The `web/` and `api/` trees below are planned and must not be treated as existing files.

## 1. Repository root

```text
caterpro/
├── web/                  # Planned: Next.js frontend application
├── api/                  # Planned: Express backend application
├── docs/                 # Current: this documentation (exists)
└── README.md             # Planned: short repository entry point
```

Rules:

1. `docs/` lives at the repository root. Never place a second `docs/` inside `web/` or `api/`.
2. `web/` and `api/` are independent npm projects. There is no root `package.json` planned.
3. No application source files exist yet. Creating them is a separate future task.

## 2. Planned frontend tree

Detailed in [Frontend folder structure](frontend/folder-structure.md).

```text
web/
├── public/
│   └── images/                    # Static illustrative assets
├── src/
│   ├── app/
│   │   ├── (public)/              # Home, packages, package detail, about, contact
│   │   ├── (auth)/                # Login, register, password recovery
│   │   ├── (customer)/dashboard/  # Customer area
│   │   ├── (manager)/manager/     # Manager area
│   │   ├── api/                   # Optional thin BFF proxies (reserved)
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── error.tsx
│   │   ├── loading.tsx
│   │   └── not-found.tsx
│   ├── components/                # ui, layout, packages, booking, payment, ai, common
│   ├── config/                    # routes, env parsing, permission helpers
│   ├── hooks/                     # Domain and utility hooks
│   ├── lib/                       # api-client, query-keys, formatters, validators
│   ├── middleware.ts              # Reserved; use proxy.ts on Next 16 (planned)
│   ├── providers/                 # Query, auth, toast providers
│   ├── proxy.ts                   # Planned route gating on Next 16
│   ├── store/                     # Zustand stores
│   └── types/                     # Shared TypeScript contracts
├── tests/                         # Planned unit, component, and e2e tests
├── .env.example                   # Planned: names only, no values
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
└── vitest.config.ts
```

## 3. Planned backend tree

Detailed in [Backend folder structure](backend/folder-structure.md).

```text
api/
├── src/
│   ├── config/                    # env, database, cors, logger, openapi
│   ├── constants/                 # roles, error codes, status values
│   ├── database/
│   │   ├── connection.ts
│   │   ├── models/
│   │   └── repositories/
│   ├── integrations/              # payment, ai, email adapters
│   ├── jobs/                      # Planned scheduled handlers
│   ├── modules/
│   │   ├── auth/
│   │   ├── user/
│   │   ├── category/
│   │   ├── package/
│   │   ├── booking/
│   │   ├── payment/
│   │   ├── manager/
│   │   └── ai/
│   ├── common/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── responses/
│   │   └── utils/
│   ├── types/
│   ├── app.ts
│   └── server.ts
├── tests/                         # Planned unit, integration, and e2e tests
├── openapi.yaml                   # Planned contract-first API specification
├── .env.example                   # Planned: names only, no values
├── eslint.config.mjs
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## 4. Current documentation tree

```text
docs/
├── README.md
├── project-overview.md
├── system-architecture.md
├── project-structure.md
├── frontend/
│   ├── folder-structure.md
│   ├── routing.md
│   ├── components.md
│   ├── state-management.md
│   ├── api-integration.md
│   └── authentication.md
├── backend/
│   ├── folder-structure.md
│   ├── architecture.md
│   ├── modules.md
│   ├── routes.md
│   ├── controllers.md
│   ├── services.md
│   ├── middleware.md
│   ├── authentication.md
│   └── authorization.md
├── api/
│   ├── api-overview.md
│   ├── authentication-api.md
│   ├── user-api.md
│   ├── manager-api.md
│   ├── package-api.md
│   ├── category-api.md
│   ├── booking-api.md
│   ├── payment-api.md
│   └── ai-api.md
├── database/
│   ├── collections.md
│   ├── schemas.md
│   ├── relationships.md
│   └── aggregation.md
├── features/
│   ├── booking-workflow.md
│   ├── payment-workflow.md
│   ├── package-management.md
│   ├── dashboard.md
│   └── ai-assistant.md
├── security/
│   ├── security-overview.md
│   ├── jwt-verification.md
│   └── role-permissions.md
├── setup/
│   ├── installation.md
│   ├── environment-variables.md
│   └── deployment.md
└── development/
    ├── coding-conventions.md
    ├── testing.md
    ├── git-workflow.md
    └── troubleshooting.md
```

The main index is [docs/README.md](README.md).

## 5. Ownership boundaries

| Area | Owned by | May depend on | Must not depend on |
| --- | --- | --- | --- |
| `web/src/app` | Frontend | components, hooks, lib, types, providers | api internals, MongoDB |
| `web/src/components` | Frontend | lib, types, hooks | Direct network calls except through `lib/api-client` |
| `web/src/store` | Frontend | types | Server state that belongs in TanStack Query |
| `api/src/modules/*` | Backend domain owner | common, config, database, integrations | Other modules' models and controllers |
| `api/src/common` | Backend platform | config, constants | Domain modules |
| `api/src/integrations` | Backend platform | config | Domain services |
| `docs/` | Documentation maintainers | Nothing at runtime | Generated build output |

## 6. File naming conventions (planned)

| Artifact | Pattern | Example |
| --- | --- | --- |
| Route file | `route.ts` / `page.tsx` | `src/app/(public)/packages/page.tsx` |
| Component | `PascalCase.tsx` | `PackageCard.tsx` |
| Hook | `useThing.ts` | `useBookings.ts` |
| Store | `thing-store.ts` | `auth-store.ts` |
| API module files | `<module>.routes.ts`, `.controller.ts`, `.service.ts`, `.validator.ts`, `.types.ts` | `booking.service.ts` |
| Model | `plural.model.ts` | `bookings.model.ts` |
| Repository | `plural.repository.ts` | `bookings.repository.ts` |
| Middleware | `kebab-case.ts` | `require-auth.ts` |
| Test | `<subject>.test.ts` / `.spec.ts` | `booking.service.test.ts` |
| Documentation | `kebab-case.md` | `booking-workflow.md` |

## 7. Planned ignore rules

The following should be excluded from version control when the applications are created:

- `node_modules/`, `.next/`, `dist/`, `build/`, `coverage/`
- `.env`, `.env.local`, `.env.*.local`
- Uploaded files under a runtime upload directory
- Logs and OS/editor artifacts

Only `.env.example` files with variable names and no values are committed. See [Environment variables](setup/environment-variables.md).

## 8. Verification checklist for future implementation

- [ ] `docs/` remains at the repository root.
- [ ] No `docs/` directory created inside `web/` or `api/`.
- [ ] Frontend never imports backend code and vice versa.
- [ ] Each backend domain has all five planned module files where applicable.
- [ ] Every new endpoint appears in `api/openapi.yaml` and in [Routes](backend/routes.md).
- [ ] Every new collection appears in [Collections](database/collections.md) and [Schemas](database/schemas.md).

## 9. Related documents

- [Frontend folder structure](frontend/folder-structure.md)
- [Backend folder structure](backend/folder-structure.md)
- [System architecture](system-architecture.md)
