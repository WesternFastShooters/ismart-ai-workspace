# Query Resolution Verification Matrix

This matrix defines the required test scenarios for the `gate-widget-render-on-resolved-query` change.

Focus:

- frontend candidate schema normalization
- frontend schema to backend graph-query compilation correctness
- retry and fallback behavior
- render gating so unresolved widgets never mount

Notes:

- The current codebase compiles `QuerySchema` into internal `GraphRequest`, not a public `graphSQL` string.
- These scenarios therefore treat "graphSQL expression correctness" as "the frontend schema compiles into the correct canonical backend graph query plan and returns the correct slice payload".
- If a future internal `graphSQL` IR is introduced, these same scenario ids should be reused against that IR.

## 1. Candidate Schema Normalization

| ID | Layer | Scenario | Expected Result |
| --- | --- | --- | --- |
| NORM-001 | Frontend resolver | Candidate grid schema includes duplicate fields | Duplicates are removed before request |
| NORM-002 | Frontend resolver | Candidate grid schema omits required fields | Required fields are restored before request |
| NORM-003 | Frontend resolver | Candidate schema exceeds field count limit | Field list is truncated to the legal limit |
| NORM-004 | Frontend resolver | Candidate schema contains illegal sort field | Illegal sort is dropped before request |
| NORM-005 | Frontend resolver | Candidate schema contains illegal filter op | Illegal filter is dropped before request |
| NORM-006 | Frontend resolver | Candidate schema contains invalid pagination values | Pagination is clamped to legal values |
| NORM-007 | Frontend resolver | Requery path reuses saved canonical schema fields | Existing fields are preserved instead of collapsing to empty |
| NORM-008 | Frontend resolver | Catalog for unrelated entity is incomplete during requery | Resolver does not erase already-canonical active fields |

## 2. Schema To Backend Graph Query Mapping

| ID | Layer | Scenario | Expected Result |
| --- | --- | --- | --- |
| MAP-001 | Compiler unit | Requirement grid schema fields map to identical `GraphRequest.Fields` order | Compiled field projection matches canonical schema |
| MAP-002 | Compiler unit | Schema sort clauses map to `GraphRequest.Sort` | Sort plan matches expected fields and directions |
| MAP-003 | Compiler unit | Schema filters map to `GraphRequest.Filters` | Filter plan matches expected field/op/value triples |
| MAP-004 | Compiler unit | Requirement entity schema routes to requirement graph executor | Backend uses requirement record loader |
| MAP-005 | Compiler unit | Task schema routes to task graph executor | Backend uses task row loader |
| MAP-006 | Integration | Requirement schema with title/status columns returns matching `data-grid` columns and row values | Projection result matches schema order |
| MAP-007 | Integration | Reordered frontend schema returns reordered payload columns | Payload order follows schema order exactly |
| MAP-008 | Integration | Schema with date sort returns rows in canonical sorted order | Backend sort behavior matches compiled sort plan |
| MAP-009 | Integration | Schema with filter returns only matching rows | Backend filter behavior matches compiled filter plan |
| MAP-010 | Integration | Same frontend schema yields stable `querySchemaId` reuse when provided | Backend honors canonical schema identity |

## 3. Repair Retry And Fallback

| ID | Layer | Scenario | Expected Result |
| --- | --- | --- | --- |
| RETRY-001 | Backend handler | Unknown field returns structured `INVALID_QUERY_SCHEMA` payload | Response includes issue kind and `dropFields` repair hint |
| RETRY-002 | Backend handler | Invalid sort field returns structured repair hint | Response includes `dropSortFields` |
| RETRY-003 | Backend handler | Invalid filter op returns structured repair hint | Response includes `dropFilterFields` |
| RETRY-004 | Frontend resolver | First attempt fails with unknown optional field | Resolver retries with repaired schema |
| RETRY-005 | Frontend resolver | Second attempt succeeds after dropping invalid field | Resolver returns success with `resolutionStrategy=repair` |
| RETRY-006 | Frontend resolver | Repair retry still fails but fallback schema succeeds | Resolver returns success with `resolutionStrategy=fallback` |
| RETRY-007 | Frontend resolver | Candidate, repair, and fallback all fail | Resolver returns unresolved result after bounded retries |
| RETRY-008 | Frontend resolver | Fallback schema for requirement grid uses canonical required fields | Fallback fields are exactly `title + status` |
| RETRY-009 | Frontend resolver | Fallback schema for task grid uses canonical required fields | Fallback fields are exactly `task.title + task.status` |

## 4. Render Gate

| ID | Layer | Scenario | Expected Result |
| --- | --- | --- | --- |
| GATE-001 | Orchestrator | First query resolves successfully | Workspace is created with resolved slice payload |
| GATE-002 | Orchestrator | First query exhausts retries | No workspace is returned for that protocol widget |
| GATE-003 | Orchestrator | Follow-up "add column" resolves successfully | Widget patch replaces visible widget with resolved payload |
| GATE-004 | Orchestrator | Follow-up "add column" exhausts retries | No widget patch is emitted; warning trace is returned |
| GATE-005 | AppShell requery | Execute refresh returns `requery` and resolver succeeds | Widget updates with resolved payload |
| GATE-006 | AppShell requery | Execute refresh returns `requery` and resolver fails | Existing widget remains mounted with prior data |
| GATE-007 | UI integration | Suppressed protocol widget does not mount an empty table shell | DOM does not contain the candidate widget |
| GATE-008 | UI integration | Suppressed widget path surfaces controlled failure message | User sees failure message instead of blank container |

## 5. Cross-Layer Regression

| ID | Layer | Scenario | Expected Result |
| --- | --- | --- | --- |
| XREG-001 | End-to-end integration | Candidate schema -> backend query -> resolved widget mount | Full chain succeeds for requirement grid |
| XREG-002 | End-to-end integration | Candidate schema with one invalid optional field | Full chain succeeds via repair retry and mounts valid widget |
| XREG-003 | End-to-end integration | Candidate schema with invalid optional fields and invalid sort | Full chain succeeds via fallback schema and mounts minimal valid widget |
| XREG-004 | End-to-end integration | Candidate schema with unsupported renderer/entity pairing | Widget is suppressed and no empty shell is mounted |

## 6. Suggested Initial Implementation Order

1. `NORM-001..008`
2. `MAP-001..010`
3. `RETRY-001..009`
4. `GATE-001..008`
5. `XREG-001..004`
