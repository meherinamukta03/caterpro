---
title: Git Workflow
status: Design Specification
scope: Planned
last_reviewed: 2026-12-19
---

# Git Workflow

> **Status: Design Specification — Planned.** Repository history and remote configuration are **Unknown / Unavailable**.

## 1. Branch model

| Branch | Purpose | Protection |
| --- | --- | --- |
| `main` | Production-ready code. | Protected; no direct pushes. |
| `develop` | Integration branch for completed work. | Protected; no direct pushes. |
| `feature/<scope>` | New capability. | Short-lived. |
| `fix/<scope>` | Bug fix. | Short-lived. |
| `docs/<scope>` | Documentation-only change. | Short-lived. |
| `chore/<scope>` | Tooling/dependency work. | Short-lived. |

Examples: `feature/booking-workflow`, `docs/api-contracts`, `fix/refresh-rotation`.

## 2. Commit convention

Use Conventional Commits:

```text
<type>(<scope>): <short imperative summary>

[optional body]
[optional footer]
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `build`, `ci`.

Examples:

```text
docs(api): define booking lifecycle contracts
feat(booking): add state transition validation
fix(auth): revoke token family on refresh reuse
```

Rules:

- One logical change per commit.
- Do not commit secrets, `.env` files, build output, or generated artifacts.
- Update documentation in the same commit when behavior changes.

## 3. Pull request process

1. Branch from `develop`.
2. Keep the branch focused and rebase or merge `develop` regularly.
3. Run lint, build, and tests in both applications.
4. Open a PR with:
   - summary of change;
   - affected documents;
   - API/schema/permission changes;
   - test evidence;
   - rollback notes if data behavior changed.
5. Obtain at least one review (planned requirement).
6. Merge via squash or merge commit; policy is **Design Decision pending**.

## 4. Review checklist

- [ ] Contract documents updated (`api/*.md`, `openapi.yaml`).
- [ ] Route registry and role matrix still consistent.
- [ ] Schema/relationship docs updated for model changes.
- [ ] No invented status labels; feature statuses accurate.
- [ ] No secrets or sensitive values in diff.
- [ ] Tests cover new behavior.
- [ ] Mermaid diagrams still valid.

## 5. Release tagging (planned)

Use semantic version tags `vMAJOR.MINOR.PATCH`. Breaking API changes require a major version or a new `/api/v2` path. See [Backend routes](../backend/routes.md).

## 6. Documentation changes

Documentation-only commits use the `docs/` scope and must not modify application code. This documentation task follows that rule: only root-level `docs/` files are created.

## 7. Handling sensitive data in history

If a secret is committed:

1. Rotate the secret immediately.
2. Revoke affected sessions where applicable.
3. Remove the value from history using the platform-approved process.
4. Record an incident note without including the secret value.

See [Security overview](../security/security-overview.md).

## 8. Related documents

- [Coding conventions](coding-conventions.md)
- [Testing](testing.md)
- [Troubleshooting](troubleshooting.md)
