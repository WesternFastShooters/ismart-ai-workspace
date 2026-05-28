## Why

The repository now has focused query-resolution coverage for the requirement read path, but it still lacks one declared verification change for the broader PMO read/write closure that users actually perceive: data must load, the UI must render and remain interactive, edits must issue canonical backend requests, writes must persist to SQLite, and rereads must show the persisted result. Without that coverage, regressions can still pass unit tests while failing the real "can I read, operate, and trust this workbench?" workflow.

## What Changes

- Add a dedicated verification change for PMO read/write closure across representative requirement, bug, and protocol-only PMO capabilities.
- Define mandatory integration coverage for the requirement read/write loop: query render, table edit, delta preview/execute, SQLite persistence, and requery-backed UI refresh.
- Define mandatory integration coverage for the bug action loop: list render, approval-gated create, backend persistence, and reread visibility.
- Define mandatory read-only smoke coverage for other protocol PMO entities: task, milestone, risk, and issue.
- Define mandatory interaction coverage for advanced requirement protocol containers: add-column requery, gantt reschedule, and kanban status transition.
- Record which scenarios must run in backend router integration, frontend integration, and local full-chain smoke so future refactors cannot silently drop closure coverage.

## Capabilities

### New Capabilities
- `pmo-read-write-integration-verification`: Defines the required read/write closure integration coverage for representative PMO workbench capabilities, including query render, interaction, persistence, and reread verification.

### Modified Capabilities
- `verification-readiness`: Tighten verification policy so representative PMO read/write closure cases are mandatory integration coverage, not optional follow-up smoke tests.

## Impact

- OpenSpec artifacts under `openspec/changes/add-pmo-read-write-integration-coverage/`
- Main spec delta in `openspec/specs/verification-readiness/spec.md`
- New verification spec for PMO closure coverage under `openspec/specs/pmo-read-write-integration-verification/spec.md`
- Frontend integration and local smoke centered on `apps/web/tests/integration/**` and protocol interaction coverage in `apps/web/src/shell/*.test.tsx`
- Backend router integration centered on `apps/api/tests/integration/**`
