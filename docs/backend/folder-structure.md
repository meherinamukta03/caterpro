---
title: Backend Folder Structure
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Backend Folder Structure

> **Status: Design Specification — Planned.** The `api/` directory does not exist yet. This is the intended layout.

## 1. Principles

1. Group code by domain module, not by technical layer.
2. Each module owns its route, controller, service, validator, and type definitions.
3. Shared infrastructure lives in `src/common`, `src/config`, and `src/database`.
4. Third-party SDKs are isolated in `src/integrations`.
5. No module imports another module's model or controller.

## 2. Planned tree

```text
api/
├── src/
│   ├── app.ts                              # Express app assembly
│   ├── server.ts                           # HTTP server bootstrap
│   ├── config/
│   │   ├── env.ts                          # Validated environment configuration
│   │   ├── database.ts                     # Connection options
│   │   ├── cors.ts
│   │   ├── logger.ts
│   │   └── openapi.ts                      # Serves contract metadata
│   ├── constants/
│   │   ├── roles.ts
│   │   ├── permissions.ts
│   │   ├── http-status.ts
│   │   ├── error-codes.ts
│   │   └── domain-status.ts
│   ├── database/
│   │   ├── connection.ts
│   │   ├── models/
│   │   │   ├── users.model.ts
│   │   │   ├── refresh_tokens.model.ts
│   │   │   ├── categories.model.ts
│   │   │   ├── packages.model.ts
│   │   │   ├── bookings.model.ts
│   │   │   ├── payments.model.ts
│   │   │   ├── ai_conversations.model.ts
│   │   │   └── audit_logs.model.ts
│   │   └── repositories/
│   │       ├── users.repository.ts
│   │       ├── categories.repository.ts
│   │       ├── packages.repository.ts
│   │       ├── bookings.repository.ts
│   │       ├── payments.repository.ts
│   │       ├── ai-conversations.repository.ts
│   │       └── audit-logs.repository.ts
│   ├── integrations/
│   │   ├── payment/
│   │   │   ├── payment-provider.interface.ts
│   │   │   ├── stripe-like.adapter.ts        # Illustrative adapter name
│   │   │   └── factory.ts
│   │   ├── ai/
│   │   │   ├── ai-provider.interface.ts
│   │   │   ├── http-ai.adapter.ts
│   │   │   └── factory.ts
│   │   └── email/
│   │       ├── email-provider.interface.ts
│   │       └── factory.ts
│   ├── jobs/
│   │   ├── booking-reminder.job.ts
│   │   ├── payment-reconciliation.job.ts
│   │   └── refresh-cleanup.job.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.validator.ts
│   │   │   └── auth.types.ts
│   │   ├── user/          # user.routes.ts, .controller.ts, .service.ts, .validator.ts, .types.ts
│   │   ├── category/      # Same five-file pattern
│   │   ├── package/       # Same five-file pattern
│   │   ├── booking/       # Same five-file pattern
│   │   ├── payment/       # Same five-file pattern + webhook.verifier.ts
│   │   ├── manager/       # Same five-file pattern
│   │   └── ai/            # Same five-file pattern + prompt-builder.ts
│   ├── common/
│   │   ├── errors/
│   │   │   ├── AppError.ts
│   │   │   ├── error-codes.ts
│   │   │   └── error-handler.ts
│   │   ├── middleware/
│   │   │   ├── request-id.ts
│   │   │   ├── request-logger.ts
│   │   │   ├── authenticate.ts
│   │   │   ├── authorize.ts
│   │   │   ├── validate.ts
│   │   │   ├── rate-limit.ts
│   │   │   ├── not-found.ts
│   │   │   └── index.ts
│   │   ├── responses/
│   │   │   ├── success.ts
│   │   │   └── pagination.ts
│   │   └── utils/
│   │       ├── async-handler.ts
│   │       ├── jwt.ts
│   │       ├── password.ts
│   │       ├── ids.ts
│   │       └── dates.ts
│   └── types/
│       ├── express.d.ts                    # Authenticated request augmentation
│       └── index.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── openapi.yaml                            # Planned API contract
├── .env.example
├── eslint.config.mjs
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## 3. Module anatomy

Each domain module follows this pattern:

| File | Responsibility |
| --- | --- |
| `<module>.routes.ts` | Declares paths and middleware chains. No logic. |
| `<module>.controller.ts` | Reads request, calls service, formats response. No database access. |
| `<module>.service.ts` | Business rules, validation of state, transaction coordination. |
| `<module>.validator.ts` | Zod schemas for params, query, and body. |
| `<module>.types.ts` | Request/response DTOs and domain types. |

Additional files (for example `webhook.verifier.ts` or `prompt-builder.ts`) are allowed when a module has a distinct technical concern. Do not add files that do not have a clear owner.

## 4. Layer responsibilities

| Folder | Responsibility |
| --- | --- |
| `config/` | Parse and validate environment variables; no business logic. |
| `constants/` | Enums and stable code values shared across modules. |
| `database/models` | Mongoose schemas, indexes, and hooks. |
| `database/repositories` | Query construction and data access primitives. |
| `integrations/` | External provider communication and response normalization. |
| `jobs/` | Scheduled and deferred work triggered by domain events. |
| `common/` | Cross-cutting middleware, errors, response helpers, utilities. |
| `modules/` | Domain behavior and HTTP surface. |
| `types/` | TypeScript augmentation and shared type declarations. |

See [Backend architecture](architecture.md).

## 5. Import direction

```text
routes → controller → service → repository → model
                          ↓
                     integrations
                          ↓
                       config
```

- `common/` may be imported by any layer.
- `modules/` may import `common`, `config`, `constants`, `database`, `integrations`, and its own files.
- `database/`, `integrations/`, and `config/` must not import `modules/`.
- Cross-module imports are prohibited; use service interfaces or events.

## 6. Root entry points

| File | Responsibility |
| --- | --- |
| `src/app.ts` | Create Express app, register middleware and module routers, export app for tests. |
| `src/server.ts` | Validate env, connect to MongoDB, start HTTP listener, handle shutdown signals. |

Keeping `app.ts` free of listener side effects allows Supertest integration tests to import it directly.

## 7. Non-existing files explicitly

The following are intentionally **not** planned:

- A second documentation directory inside `api/`. The API contract is `api/openapi.yaml`; project documentation is at the repository root in `docs/`.
- A Prisma schema, SQL migration folder, or Redis model layer.
- A GraphQL schema.
- A monolithic `routes.ts` containing all endpoints.

## 8. Verification checklist for future implementation

- [ ] Every module has the five-file pattern where applicable.
- [ ] No controller imports a Mongoose model.
- [ ] No service imports another module's controller.
- [ ] Environment access happens only through `config/env.ts`.
- [ ] `app.ts` can be imported without opening a database connection.
- [ ] All endpoint paths are mounted under `/api/v1` except health checks.

## 9. Related documents

- [Backend architecture](architecture.md)
- [Modules](modules.md)
- [Routes](routes.md)
- [Project structure](../project-structure.md)
