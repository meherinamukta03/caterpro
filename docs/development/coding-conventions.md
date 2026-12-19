---
title: Coding Conventions
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Coding Conventions

> **Status: Design Specification — Planned.** These rules apply when `web/` and `api/` are created.

## 1. General

1. TypeScript strict mode in both applications.
2. No `any` unless justified by an external library boundary and documented in a comment.
3. Prefer `type` for data shapes and `interface` for augmentable contracts.
4. Use `null` for absent optional values; avoid `undefined` in persisted data.
5. Keep functions small and named for the action they perform.
6. Formatting and linting are enforced by ESLint; exact formatter configuration is a project decision.

## 2. Naming

| Artifact | Convention | Example |
| --- | --- | --- |
| Files (components) | `PascalCase.tsx` | `PackageCard.tsx` |
| Files (modules/helpers) | `kebab-case.ts` | `booking.service.ts` |
| Hooks | `useCamelCase.ts` | `useBookings.ts` |
| Types/interfaces | `PascalCase` | `BookingDetail` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_PAGE_SIZE` |
| Functions/variables | `camelCase` | `computeTotalMinor` |
| Enums/members | `UPPER_SNAKE_CASE` string values | `CONFIRMED` |
| Collections | lowercase plural | `bookings` |
| Mongo fields | `camelCase` | `bookingNumber` |
| Error codes | `UPPER_SNAKE_CASE` | `STATE_TRANSITION_INVALID` |

## 3. Backend layering rules

| Rule | Detail |
| --- | --- |
| Controllers | No database access, no business rules, no token logic. |
| Services | No `req`/`res`; receive DTOs and return domain results. |
| Repositories | No authorization decisions; only query construction. |
| Models | Schema, indexes, simple helpers only. |
| Routes | Middleware chains and path declarations only. |
| Integrations | No imports from `modules/`. |

See [Backend architecture](../backend/architecture.md).

## 4. Frontend layering rules

| Rule | Detail |
| --- | --- |
| Primitives | No domain knowledge and no network calls. |
| Domain components | Receive typed props; no direct API calls. |
| Hooks | Own data fetching via `api-client`. |
| Pages | Compose components; handle route params. |
| Stores | Ephemeral client state only. |
| Types | Mirror the documented API contract. |

See [Frontend folder structure](../frontend/folder-structure.md).

## 5. Error handling

- Backend throws typed `AppError`; centralized middleware formats responses.
- Use stable error codes from [API overview](../api/api-overview.md).
- Frontend converts API errors into user-facing messages by code.
- Never expose stack traces, secrets, or provider internals.
- Always include `requestId` in logs and error contracts.

## 6. Validation

- Define Zod schemas in `<module>.validator.ts` on the backend.
- Validate `params`, `query`, and `body` separately.
- Reject unknown query keys.
- Frontend forms reuse equivalent schemas conceptually; a shared package may be introduced later.
- Business rules belong in services, not in validators.

## 7. Async and data access

- Use `async/await`; avoid callback style.
- Wrap async controllers with `async-handler`.
- Pass `AbortSignal` through frontend fetches.
- Use repository methods instead of ad-hoc model queries in services.
- Never interpolate user input into query strings or shell commands.

## 8. Comments and documentation

- Comment *why*, not *what*, for non-obvious business rules.
- Keep comments aligned with code; delete stale comments.
- Update `docs/` in the same change that alters an endpoint, schema, permission, or workflow.
- Do not add a second `docs/` directory inside `web/` or `api/`.

## 9. Tests

- Unit tests for services and pure utilities.
- Integration tests for routes with a test database.
- Component tests for critical UI states.
- End-to-end tests for login, booking, and payment flows.
- Test names describe behavior, e.g. `rejects a booking transition from COMPLETED`.

See [Testing](testing.md).

## 10. Security practices

- Never commit secrets or example values that look real.
- Never log tokens, cookies, passwords, or provider secrets.
- Do not use `dangerouslySetInnerHTML`.
- Validate redirect targets against configured origins.
- Re-check ownership server-side even when the UI hides the action.

## 11. Dependency practices

- Prefer no new dependency unless an existing one cannot solve the problem.
- Keep runtime and dev dependencies separated.
- Pin major versions in manifests; commit lockfiles.
- Review dependency updates for breaking changes before merging.

## 12. Review checklist

- [ ] Types are explicit and strict-compatible.
- [ ] Layer boundaries respected.
- [ ] Validation and authorization present.
- [ ] Error codes from the catalog used.
- [ ] Contract docs and diagrams updated.
- [ ] Tests added or updated.
- [ ] No secrets or sensitive data in diff.

## 13. Related documents

- [Git workflow](git-workflow.md)
- [Testing](testing.md)
- [Project structure](../project-structure.md)
- [Security overview](../security/security-overview.md)
