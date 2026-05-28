## Context

The repository already has:

- backend-owned PMO demo data in Go + SQLite
- protocol query resolution for requirement and other PMO entities
- approval-gated bug writes
- protocol widget actions for requirement table, gantt, and kanban
- focused integration coverage for the requirement query-resolution chain

What is still missing is a single declared implementation slice that proves the broader user-visible closure:

1. data can be read from the backend and rendered into a visible workbench container
2. the rendered container remains interactive
3. user edits or actions issue the canonical backend request path
4. the backend persists the change into SQLite
5. the frontend rereads or refreshes from the backend and shows the persisted result

This change is cross-cutting because it touches:

- frontend app integration and protocol interaction tests in `apps/web`
- backend router integration tests in `apps/api`
- seeded PMO datasets that drive deterministic read and reread expectations
- OpenSpec verification contracts that declare which representative PMO capabilities are mandatory closure coverage

The key constraint is that the repository should verify representative capability classes instead of exploding into hundreds of schema-specific cases. This change therefore validates the real closure on a bounded set of high-signal entities and interactions.

## Goals / Non-Goals

**Goals:**

- Prove the requirement read/write closure through the real protocol stack: query render, editable table interaction, delta preview/execute, SQLite persistence, and reread-backed UI refresh.
- Prove the bug approval write closure through the real app flow: list render, create proposal, approval, backend persistence, and reread visibility.
- Prove representative read-only protocol coverage for other PMO entities: task, milestone, risk, and issue.
- Prove advanced requirement protocol interactions that materially exercise different mutation shapes: add-column requery, gantt reschedule, and kanban status transition.
- Keep the scenario inventory deterministic and traceable so future refactors preserve these closure guarantees.

**Non-Goals:**

- Exhaustively validating every catalog field permutation or every possible schema shape.
- Re-architecting the protocol model, replacing `QuerySchema`, or exposing a public graph query language.
- Turning this change into broad visual regression coverage or non-PMO feature testing.
- Duplicating unit coverage that already belongs in lower-level resolver, compiler, or widget tests.

## Decisions

### 1. Use representative capability classes instead of exhaustive entity matrices

This change will verify one full read/write protocol entity (`requirement`), one full approval-gated action entity (`bug`), and four read-only protocol entities (`task`, `milestone`, `risk`, `issue`).

Rationale:

- `requirement` is the richest protocol path: query resolution, editable grid, requery, gantt, and kanban.
- `bug` covers the distinct approval-gated mutation path and backend canonical write response handling.
- `task`, `milestone`, `risk`, and `issue` prove that non-requirement PMO protocol entities still render correctly through the shared backend/frontend path without requiring separate write semantics in this slice.

Alternatives considered:

- Test every PMO entity with both read and write closure.
  Rejected because the repository does not yet expose equivalent write semantics for every PMO entity, and the resulting suite would grow faster than the product surface justifies.

### 2. Split closure coverage across three layers

The change will use:

- backend router integration for transport, validation, service wiring, persistence, and response-shape guarantees
- frontend integration for app/runtime rendering, interaction orchestration, and visible widget refresh behavior
- local full-chain smoke for a thin set of real web-to-Go flows that confirm the whole stack works together

Rationale:

- Backend router tests localize persistence and response failures quickly.
- Frontend integration tests localize render/interaction/runtime failures without paying full browser cost.
- Full-chain smoke verifies the real stack that users experience and guards against hidden coupling between web startup, local API boot, and seeded data.

Alternatives considered:

- Push closure coverage only into Playwright or browser-style journeys.
  Rejected because failures would be slower to diagnose and the suite would become brittle before the interaction surface stabilizes.

### 3. Treat reread-backed UI confirmation as mandatory for write closure

Write closure will not be considered complete when the backend only returns a success status. Tests must prove that the visible widget shows the persisted backend value after the refresh path executes.

Rationale:

- The user requirement is not "request returned 200"; it is "I changed data and the UI still reflects backend truth."
- This directly protects against client-side optimistic patches that diverge from SQLite or against refresh policies that stop requerying after refactors.

Alternatives considered:

- Accept preview/execute success as sufficient.
  Rejected because it leaves the highest-risk regression untested: UI claims success while backend truth and visible state drift apart.

### 4. Keep failure and recovery coverage strongest on requirement paths

This change will focus recovery-oriented behavior on the requirement protocol path because it already owns query repair, fallback, and richer interaction semantics. Other PMO protocol entities in this slice are primarily read-only smoke coverage.

Rationale:

- Requirement is where the repository already has structured retry and requery semantics.
- Repeating the same failure-recovery matrix across every read-only PMO entity would duplicate coverage without increasing confidence proportionally.

Alternatives considered:

- Mirror the full retry/fallback matrix for task, milestone, risk, and issue.
  Rejected because those entities currently contribute more value as cross-entity render contract smoke than as repeated retry laboratories.

### 5. Reuse existing integration directories and keep cross-layer files grouped by capability

Implementation will keep tests under the unified integration locations already introduced:

- `apps/api/tests/integration/**`
- `apps/web/tests/integration/**`

New requirement, bug, and PMO closure scenarios should group by chain responsibility rather than scattering ad hoc into legacy file locations.

Rationale:

- The repo already started consolidating integration coverage.
- Grouping by capability chain makes OpenSpec traceability and future debugging cheaper.

Alternatives considered:

- Continue adding isolated integration cases beside whichever source module happens to use the capability.
  Rejected because it weakens discoverability and repeats the pre-consolidation sprawl.

## Risks / Trade-offs

- [Real-stack smoke becomes flaky because local web tests fight over the same API port] -> Run web integration suites serially when they boot the local Go API, and keep port-owning tests isolated from parallel invocation.
- [Seed data drift makes value assertions brittle] -> Assert on canonical seeded values that are intentionally stable, and prefer "contains persisted value" checks over fragile exact-row-position assumptions.
- [Frontend tests accidentally prove mocked behavior instead of backend-shaped behavior] -> Keep app integration and query-resolution integration on API-shaped responses and local Go boot paths rather than browser-owned business repositories.
- [Write tests pass on optimistic client state without proving SQLite persistence] -> Add reread assertions and backend router persistence checks for every write-closure scenario.
- [Scope creep into every PMO domain] -> Bound this slice to requirement full closure, bug full closure, and read-only smoke for the remaining protocol PMO entities.

## Migration Plan

1. Land the OpenSpec change artifacts and scenario inventory.
2. Extend backend router integration coverage for requirement write reread confirmation and bug write reread confirmation where needed.
3. Add frontend app integration and protocol interaction tests for requirement closure and bug closure.
4. Add read-only smoke coverage for task, milestone, risk, and issue protocol renders.
5. Add advanced requirement interaction coverage for add-column, gantt reschedule, and kanban transition paths.
6. Run the targeted suites serially, then record executed evidence and any deferred cases before archiving.

## Open Questions

- Whether the local full-chain bug closure should stay in the current app integration harness or later move to browser-level journey coverage once the same approval flow is also represented in Playwright.
- Whether requirement advanced interaction smoke should verify all three interaction surfaces in one file or split grid/gantt/kanban into separate focused integration files for easier debugging.
