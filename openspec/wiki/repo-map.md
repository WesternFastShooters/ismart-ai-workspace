# Repository Map

This page answers:

- Where is a feature usually implemented now?
- Which workspace owns which responsibility?
- Which files should an agent open first before broader scanning?

## Monorepo Shape

```txt
apps/
  web/        UmiJS frontend: chat, workspace canvas, local IndexedDB state
  api/        Go API: chi router, SQLite-backed services, workbench engine, DeepSeek facade
packages/
  shared/     backend-generated OpenAPI TypeScript contracts + shared runtime helpers
openspec/     specs, change history, and this wiki
scripts/      repo-level dev/test runners and corpus generation pipeline
```

## Ownership Boundaries

### `apps/web`

Owns:

- route entry and app shell
- chat orchestration and action approval flow
- local persistence for conversations, traces, and personal workbench
- workspace rendering, block registry, and widget configuration
- frontend API adapters to Go endpoints

Start here when the question mentions:

- chat UI
- conversation history
- local IndexedDB state
- workbench rendering
- "why did the browser call this API?"

### `apps/api`

Owns:

- process startup and env loading
- HTTP routes and request validation
- business services for bug / revenue / knowledge / portfolio
- SQLite store implementations
- workbench catalog, query compilation, execution, and delta mutation
- DeepSeek-compatible `/api/ai/*` endpoints

Start here when the question mentions:

- backend
- router / handler
- SQLite data
- workbench query execution
- DeepSeek

### `packages/shared`

Owns:

- generated TypeScript contracts from `apps/api/openapi/openapi.yaml`
- shared protocol and utility exports consumed by the frontend

Start here when the question mentions:

- DTO mismatch
- generated API types
- OpenAPI contract drift

### `scripts`

Owns:

- repo-level workflow wrappers for web / api / db tasks
- corpus generation and verification

Start here when the question mentions:

- dev startup flow
- db bootstrap workflow
- corpus generation

## Quick File Map

| Topic | Open These Files First | Grep Keywords |
| --- | --- | --- |
| Repo topology and boundaries | `README.md`, `openspec/specs/monorepo-workspace-topology/spec.md`, `openspec/specs/backend-api-persistence/spec.md` | `apps/web`, `apps/api`, `packages/shared`, `scripts/` |
| Frontend route and shell bootstrap | `apps/web/src/pages/ai/workspace.tsx`, `apps/web/src/shell/AppShell.tsx`, `apps/web/src/db/seed.ts` | `AppShell`, `ensureLocalState`, `routeConversationId` |
| Frontend chat orchestration | `apps/web/src/agent/orchestrator.ts`, `apps/web/src/agent/responseComposer.ts`, `apps/web/src/agent/toolRegistry.ts` | `runOrchestrator`, `composePureChatReply`, `pendingApproval` |
| Frontend gateway shell | `apps/web/src/shell/AppShell.tsx`, `apps/web/src/agent/gatewayRuntime.ts`, `apps/web/src/api/pmoApi.ts`, `apps/web/src/store/conversationStore.ts` | `streamAgentRun`, `createAgentSession`, `gatewaySessionIdByConversation`, `shouldUseGateway` |
| Frontend API bridge | `apps/web/src/api/client.ts`, `apps/web/src/api/pmoApi.ts`, `apps/web/src/agent/llmRuntime.ts` | `apiRequest`, `/api/`, `llmChat`, `VITE_AGENT_MODE` |
| Frontend workspace rendering | `apps/web/src/workspace/WorkspaceCanvas.tsx`, `apps/web/src/workspace/factories.ts`, `apps/web/src/blocks/registry.ts`, `apps/web/src/widgets/` | `WorkspaceCanvas`, `blockRegistry`, `WidgetRenderer` |
| Frontend query resolution | `apps/web/src/workbench/queryResolver.ts`, `apps/web/src/blocks/genericDefinitions.ts` | `resolveWorkbenchQuery`, `repairHint`, `fallback` |
| Frontend local state | `apps/web/src/db/appDb.ts`, `apps/web/src/db/repositories.ts`, `apps/web/src/store/` | `Dexie`, `useConversationStore`, `useWorkspaceStore` |
| Backend startup and routing | `apps/api/cmd/server/main.go`, `apps/api/internal/config/env.go`, `apps/api/internal/http/router/router.go` | `config.Load`, `httprouter.New`, `ListenAddress` |
| Backend handlers and domain services | `apps/api/internal/http/handlers/handlers.go`, `apps/api/internal/service/`, `apps/api/internal/domain/` | `AIChat`, `WorkbenchQuery`, `QueryRevenueSummary`, `SearchKnowledge` |
| Backend agent gateway | `apps/api/internal/agentgateway/service.go`, `apps/api/internal/domain/agent_gateway.go`, `apps/api/internal/http/router/router.go`, `apps/api/internal/http/handlers/handlers.go` | `/api/agent/`, `StreamRun`, `ConfirmApproval`, `render_contract_emitted` |
| SQLite store layer | `apps/api/internal/store/sqlite/db.go`, `apps/api/internal/store/sqlite/*.go`, `apps/api/migrations/001_init.sql` | `sqlite.Open`, `NewBugRepository`, `NewRequirementRepository` |
| Workbench engine | `apps/api/internal/workbench/service.go`, `apps/api/internal/workbench/catalog/catalog.go`, `apps/api/internal/workbench/compiler/compiler.go`, `apps/api/internal/workbench/graph/executor.go`, `apps/api/internal/workbench/delta/service.go` | `WorkbenchCatalog`, `Compile`, `ExecuteDataGrid`, `PreviewDelta` |
| DeepSeek integration | `apps/api/internal/llm/client.go`, `apps/api/internal/config/env.go`, `apps/web/src/agent/llmRuntime.ts` | `DEEPSEEK_`, `chat/completions`, `AGENT_MODE`, `isEnabled` |
| OpenAPI and generated contracts | `apps/api/openapi/openapi.yaml`, `packages/shared/scripts/generate-api-contracts.mjs`, `packages/shared/generated/api-contracts.ts` | `openapi`, `contracts:generate`, `openapi-typescript` |
| Verification | `apps/api/tests/integration/router/router_integration_test.go`, `apps/web/tests/integration/shell/App.integration.test.tsx`, `apps/web/tests/integration/workbench/query-resolution/QueryResolution.integration.test.tsx`, `apps/web/src/shell/AppShell.protocolActions.test.tsx` | `integration`, `query-resolution`, `router_integration`, `App.integration`, `protocolActions` |

## Recommended Triage Path

### If the question is about architecture

Read:

1. `README.md`
2. `openspec/specs/monorepo-workspace-topology/spec.md`
3. `openspec/specs/backend-api-persistence/spec.md`
4. `openspec/wiki/repo-map.md`

### If the question is about a feature implementation

Read in this order:

1. matching wiki page
2. frontend route or shell entry
3. frontend orchestrator or workspace file
4. backend router and handler
5. backend service / store / workbench engine
6. matching tests

### If the question is about a runtime problem

Check in this order:

1. env loading and startup path
2. frontend API adapter
3. backend route and handler
4. backend service / SQLite store / LLM client
5. integration or e2e tests

## Related Docs

- [ai-chat-deepseek.md](./ai-chat-deepseek.md)
- [../specs/agent-workspace-orchestration/spec.md](../specs/agent-workspace-orchestration/spec.md)
- [../specs/frontend-backend-data-integration/spec.md](../specs/frontend-backend-data-integration/spec.md)
- [../changes/replace-node-backend-with-go-sqlite/design.md](../changes/replace-node-backend-with-go-sqlite/design.md)
