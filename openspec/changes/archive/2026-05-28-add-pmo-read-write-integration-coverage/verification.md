# Verification Evidence

## Scenario Matrix

| Coverage area | Verification location | Notes |
| --- | --- | --- |
| Requirement table render -> edit -> preview/execute -> reread refresh | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real web-to-Go path with visible UI refresh assertion |
| Requirement add-column requery gating | `apps/web/tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx` | Verifies widget updates only after resolved payload returns |
| Requirement gantt reschedule persistence + reread | `apps/api/tests/integration/router/router_integration_test.go` | Verifies delta preview/execute and reread-backed persisted dates |
| Requirement kanban transition persistence + reread | `apps/api/tests/integration/router/router_integration_test.go` | Verifies status transition refreshes from backend truth |
| Bug render -> create proposal -> approval -> visible canonical row | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real app flow through approval gate |
| Task render | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real web-to-Go protocol render |
| Milestone render | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real web-to-Go protocol render |
| Risk render | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real web-to-Go protocol render |
| Issue render | `apps/web/tests/integration/shell/App.integration.test.tsx` | Real web-to-Go protocol render |
| Query resolution repair, fallback, and suppression gates | `apps/web/tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx` | Guards against empty-shell workspace mounts |

## Commands Run

All suites were run serially to avoid local API port `127.0.0.1:3001` contention.

```bash
cd apps/api && go test ./tests/integration/router
npm run test --workspace @ismart/web -- tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx
npm run test --workspace @ismart/web -- tests/integration/shell/App.integration.test.tsx
```

## Result

- `go test ./tests/integration/router`: pass
- `QueryResolution.integration.test.tsx`: pass
- `App.integration.test.tsx`: pass

## Deferred Cases

- None for this change. Broader PMO read/write closures beyond requirement and bug should be proposed as separate follow-up changes by business capability.
