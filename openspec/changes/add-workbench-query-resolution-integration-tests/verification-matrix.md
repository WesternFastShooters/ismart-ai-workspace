# Workbench Query-Resolution Integration Matrix

This matrix defines the minimum automated coverage for the chain:

`frontend candidate schema -> backend query normalization/validation -> backend graph request execution -> frontend resolved render`

The backend does not expose a public `graphSQL` string. In this repository, "graphSQL generation correctness" means that the submitted `QuerySchema` compiles into the correct internal constrained graph request and returns the correct resolved slice payload.

## 1. Backend Integration

| ID | Scenario | Expected Result |
| --- | --- | --- |
| BINT-001 | Legal requirement grid schema hits Go router with seeded SQLite data | Response is `200` with `data-grid/v1` payload matching requested field order |
| BINT-002 | Legal schema with sort and filter hits Go router | Response rows reflect compiled sort/filter semantics |
| BINT-003 | Illegal optional field is submitted | Response is machine-readable `INVALID_QUERY_SCHEMA` with repair metadata |
| BINT-004 | Illegal sort field is submitted | Response includes structured sort repair hint |
| BINT-005 | Unsupported renderer/entity pairing is submitted | Response rejects the schema without executing unrestricted query logic |

## 2. Frontend Integration

| ID | Scenario | Expected Result |
| --- | --- | --- |
| FINT-001 | Candidate schema resolves on first attempt | Resolved widget is mounted with returned payload |
| FINT-002 | Candidate schema fails once and repair retry succeeds | Runtime mounts repaired payload with no empty shell |
| FINT-003 | Candidate and repair fail but fallback succeeds | Runtime mounts canonical fallback payload |
| FINT-004 | Candidate, repair, and fallback all fail | Widget is suppressed and no empty container mounts |
| FINT-005 | Follow-up add-column requery succeeds | Existing widget is replaced or patched only after new payload resolves |

## 3. Cross-Layer Smoke

| ID | Scenario | Expected Result |
| --- | --- | --- |
| XSMOKE-001 | Requirement table render through local web-to-Go path | User-visible table appears with resolved data |
| XSMOKE-002 | One invalid optional column through local web-to-Go path | Flow succeeds via repair and still renders data |
| XSMOKE-003 | Retry exhaustion through local web-to-Go path | Visible workbench suppresses the widget and surfaces controlled failure feedback |

## 4. Traceability Rules

- Every new automated case for this change should reference one matrix id.
- Backend integration cases should live under `apps/api/tests/integration/**`.
- Frontend integration cases should live under `apps/web/tests/integration/**`.
- Browser smoke cases, if added later, should live under `apps/web/tests/e2e/`.

## 5. Executed Evidence

### Implemented coverage

- `BINT-001`, `BINT-002`, `BINT-005`: covered by `apps/api/tests/integration/router/router_integration_test.go`
- `BINT-003`, `BINT-004`: covered by the structured invalid-schema assertions in `apps/api/tests/integration/router/router_integration_test.go`
- `FINT-001` to `FINT-005`: covered by `apps/web/tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx`
- `XSMOKE-001`: covered by `apps/web/tests/integration/shell/App.integration.test.tsx`

### Executed commands

- `go test ./tests/integration/router`
- `npm run test --workspace @ismart/web -- tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx`
- `npm run test --workspace @ismart/web -- tests/integration/shell/App.integration.test.tsx`

### Requirement-chain notes

- The requirement local smoke now proves the real chain `frontend schema generation -> Go workbench query -> resolved data-grid payload -> workspace render`.
- The local smoke assertion was updated to match the current seeded requirement dataset (`统一需求池入口`) and to tolerate duplicate titles in the seed corpus.
- The local smoke helper now allows a longer staged-render wait window because the full app path includes IndexedDB writes plus render gating before the play button becomes visible.

### Deferred cases

- `XSMOKE-002` and `XSMOKE-003` remain deferred on the real local web-to-Go path.
- Reason: the current requirement chat path and query normalizer aggressively canonicalize request fields before submission, so the real local path does not naturally produce a stable "repair but still render" or "exhaust retries and suppress" scenario without introducing test-only transport stubs or artificial backend breakage.
- Those failure and recovery branches are still covered at the frontend integration layer by `FINT-002`, `FINT-003`, and `FINT-004`.
