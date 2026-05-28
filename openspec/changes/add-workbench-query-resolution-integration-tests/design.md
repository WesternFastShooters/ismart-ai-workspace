## Context

The repository now has the runtime behavior needed for query-resolution gating: frontend candidate schemas are normalized and resolved through the API client, backend workbench queries are normalized and validated before execution, repair hints are machine-readable, and unresolved widgets are suppressed instead of mounting empty shells. What is still missing is a dedicated integration-verification design that binds these cross-layer guarantees to concrete automated tests.

This verification change spans multiple modules:

- frontend resolver/orchestrator/runtime in `apps/web/src/workbench`, `apps/web/src/agent`, and `apps/web/src/shell`
- backend query validation/compilation/execution in `apps/api/internal/workbench` and `apps/api/internal/http/router`
- optional browser journey coverage in `apps/web/tests/e2e`

The major constraint is that the repository does not expose a public `graphSQL` string. The backend compiles `QuerySchema` into an internal constrained graph request and then adapts the result into slice payloads. The integration design therefore treats "graphSQL correctness" as "schema-to-backend query-plan correctness plus resolved payload correctness".

## Goals / Non-Goals

**Goals:**

- Define mandatory automated integration coverage for the chain `frontend candidate schema -> backend query normalization/validation -> backend graph request execution -> frontend resolved widget render`.
- Require explicit coverage of the four user-critical outcomes: direct success, repair retry success, canonical fallback success, and retry-exhaustion suppression.
- Keep test layers separated so compiler details stay in Go/router/frontend integration tests, while browser journeys only verify the final observable behavior.
- Reuse the existing verification matrix ids so future refactors still map back to the same scenarios.

**Non-Goals:**

- Re-architecting the query protocol, replacing `QuerySchema`, or exposing a public `graphSQL` language.
- Exhaustively testing every schema shape or every catalog permutation in browser automation.
- Turning this change into broad UI redesign coverage unrelated to query resolution.

## Decisions

### 1. Treat this as a dedicated verification change, not as incidental test backfill

Rationale:

- The risk is cross-layer and user-visible, not confined to one module.
- Without a dedicated spec/task set, integration coverage tends to collapse into isolated unit tests or informal manual checks.

Alternatives considered:

- Fold these tests into the archived render-gating change only.
  Rejected because the archived change is already complete and the repository still needs a live implementation plan for broader integration coverage.

### 2. Split the verification contract into new and modified capabilities

Rationale:

- `verification-readiness` already owns test-layer policy and must state that query-resolution bridges are mandatory integration coverage.
- `resolved-widget-query-gating` already owns the user-facing behavior and must state that its success/repair/fallback/suppress paths are mandatory integration scenarios.
- A new capability is still useful to capture the dedicated chain-specific verification surface and scenario inventory without bloating generic specs.

Alternatives considered:

- Put every new requirement only into `verification-readiness`.
  Rejected because it would hide the direct tie to render-gating behavior.

### 3. Use three verification layers for this chain

Rationale:

- Backend integration tests should prove router/service/query-execution correctness against seeded SQLite and structured error payloads.
- Frontend integration tests should prove resolver/orchestrator/runtime behavior against API-shaped responses and rendered DOM outcomes.
- Optional browser journey coverage should prove the full local web-to-Go path for a small number of representative scenarios, not the full combinatorial matrix.

Alternatives considered:

- Only browser-level Playwright coverage.
  Rejected because it is slower, harder to localize failures, and weak at diagnosing whether a breakage came from normalization, backend execution, or render gating.

### 4. Make the scenario inventory deterministic and bounded

Rationale:

- The schema space is large, so the integration suite should test equivalence classes, not every schema variant.
- The archived verification matrix already provides stable scenario ids for these classes: success, reordered projection, repair hint, repair retry, fallback retry, suppression, and requery-after-write.

Alternatives considered:

- Random or generative integration tests for schema combinations.
  Rejected for now because they are expensive to debug and would not replace the need for deterministic regression cases.

## Risks / Trade-offs

- [Too much coverage pushed into Playwright] -> Keep most mapping and retry assertions in Go/frontend integration tests and reserve browser journeys for a thin smoke layer.
- [Tests bypass the real backend contract by over-mocking] -> Require frontend integration to use API-shaped query-resolution responses and backend integration to hit the Go router with seeded data.
- [Scenario sprawl from hundreds of schema forms] -> Test canonical equivalence classes and trace them back to the verification matrix ids instead of enumerating every schema.
- [False confidence if only happy path is implemented] -> Make repair, fallback, and suppression scenarios mandatory in specs and tasks.

## Migration Plan

1. Land the OpenSpec change and approve the scenario inventory.
2. Implement backend integration cases for structured invalid-schema responses and successful query execution against seeded SQLite.
3. Implement frontend integration cases for resolver/orchestrator/runtime behavior, including suppressed-widget DOM assertions.
4. Add at least one browser journey or equivalent full-stack integration smoke case if the local stack is already deterministic enough.
5. Update the verification matrix or wiki references if test locations move.

## Open Questions

- Whether the full-stack smoke path should live in existing Playwright journeys or in a lighter-weight app integration harness that boots the local API.
- Whether requery-after-mutation belongs in this change’s first implementation slice or should remain a follow-up once mutation refresh semantics stabilize further.
