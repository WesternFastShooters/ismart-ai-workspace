## Why

The current query-resolution work added unit tests and partial integration coverage, but it still lacks a single declared verification change for the end-to-end chain from frontend candidate schema generation, through backend constrained graph query compilation/execution, to resolved payload rendering in the AI workbench. That gap is exactly where regressions would reintroduce the forbidden UX: visible UI shells without resolved data.

## What Changes

- Add a dedicated verification change for protocol workbench query-resolution integration coverage across frontend orchestration, backend query execution, and visible render gating.
- Define mandatory integration scenarios for the success path, repair retry path, canonical fallback path, and retry-exhaustion suppression path.
- Define the required test harness shape so the frontend test drives a real API-facing query-resolution bridge instead of mocking the business repositories or bypassing the backend response contract.
- Define traceability between the declared verification matrix and concrete frontend/backend integration test files.

## Capabilities

### New Capabilities
- `workbench-query-resolution-integration-verification`: Defines the required end-to-end integration coverage for candidate schema resolution, backend query execution, resolved payload rendering, and unresolved-widget suppression.

### Modified Capabilities
- `verification-readiness`: Tighten the required integration coverage so query-resolution bridges are explicitly mandatory and not left implicit inside generic integration buckets.
- `resolved-widget-query-gating`: Add verification-oriented requirements that make successful mount, retry repair, fallback retry, and suppression paths mandatory integration scenarios.

## Impact

- OpenSpec artifacts under `openspec/changes/add-workbench-query-resolution-integration-tests/`
- Main specs in `openspec/specs/verification-readiness/spec.md` and `openspec/specs/resolved-widget-query-gating/spec.md`
- Verification assets likely centered on `apps/web/src/workbench/*.test.ts`, `apps/web/src/shell/*.integration.test.tsx`, `apps/api/internal/http/router/*_integration_test.go`, and possible browser journey coverage under `apps/web/tests/e2e/`
