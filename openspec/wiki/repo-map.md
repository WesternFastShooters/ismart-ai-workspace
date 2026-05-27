# Repository Map

This page answers:

- Where is a feature usually implemented?
- Which workspace owns which responsibility?
- Which files should an agent open first?

## Monorepo Shape

```txt
apps/
  web/        UmiJS chat + workspace frontend
  api/        Go + chi + SQLite backend and DeepSeek-compatible facade
packages/
  shared/     frontend runtime protocols + backend-generated TypeScript contracts
openspec/     specs, change history, and this wiki
scripts/
  corpus/     deterministic knowledge corpus generation pipeline
```

## Ownership Boundaries

### `apps/web`

Owns:

- chat UI
- browser-side orchestration
- workspace rendering and patching
- browser-local UI state
- frontend API adapters

Start here when the question mentions:

- chatui
- workbench
- workspace patch
- topic routing
- "why did the UI decide to call this API?"

### `apps/api`

Owns:

- HTTP routes
- request handlers
- business services
- SQLite repositories and seed data
- AI facade for `/api/ai/status` and `/api/ai/chat`

Start here when the question mentions:

- backend
- api
- persistence
- DeepSeek
- environment variables
- Go service behavior

### `packages/shared`

Owns:

- generated client contracts from backend OpenAPI
- browser runtime protocols used by the frontend

Start here when the question mentions:

- response shape
- DTO mismatch
- generated types
- "where did this TypeScript API type come from?"

## Quick File Map

| Topic | Open These Files First | Grep Keywords |
| --- | --- | --- |
| Repo topology and boundaries | `README.md`, `openspec/specs/monorepo-workspace-topology/spec.md`, `openspec/specs/backend-api-persistence/spec.md` | `apps/web`, `apps/api`, `packages/shared` |
| Frontend orchestration | `apps/web/src/agent/orchestrator.ts`, `apps/web/src/agent/responseComposer.ts`, `apps/web/src/agent/llmRuntime.ts` | `intent`, `pure_chat`, `knowledge`, `llmRuntime` |
| Frontend API bridge | `apps/web/src/api/pmoApi.ts`, `apps/web/src/api/client.ts` | `/api/`, `apiRequest`, `llmChat` |
| AI backend routes | `apps/api/internal/http/router/router.go`, `apps/api/internal/http/handlers/handlers.go` | `/api/ai/chat`, `/api/ai/status`, `AIChat` |
| DeepSeek-compatible client | `apps/api/internal/llm/client.go`, `apps/api/internal/config/env.go` | `DeepSeek`, `chat/completions`, `AGENT_MODE` |
| Knowledge retrieval | `apps/api/internal/service/knowledge.go`, `apps/web/src/agent/responseComposer.ts` | `knowledge`, `citations`, `SearchKnowledge` |
| Bug flow | `apps/api/internal/service/bugs.go`, `apps/web/src/agent/orchestrator.ts` | `bug`, `CreateBug`, `QueryBugs` |
| Requirement workspace | `apps/api/internal/service/requirements.go`, `apps/web/src/agent/orchestrator.ts` | `requirements`, `gantt`, `tree`, `chart` |
| Revenue follow-up patching | `apps/api/internal/service/revenue.go`, `apps/web/src/agent/orchestrator.ts` | `revenue`, `related-projects`, `appendRegionWidget` |
| Verification | `apps/api/internal/http/router/router_integration_test.go`, `apps/web/src/shell/App.integration.test.tsx`, `apps/web/tests/e2e/ai-workspace.spec.ts` | `integration`, `Playwright`, `ai/chat` |

## Recommended Triage Path

### If the question is about architecture

Read:

1. `README.md`
2. `openspec/specs/monorepo-workspace-topology/spec.md`
3. `openspec/specs/backend-api-persistence/spec.md`
4. `openspec/changes/replace-node-backend-with-go-sqlite/design.md`

### If the question is about a feature implementation

Read in this order:

1. matching wiki page
2. frontend entry file
3. backend route or handler
4. backend service or LLM client
5. matching tests

### If the question is about a runtime problem

Check in this order:

1. environment variables
2. frontend API adapter
3. backend route
4. backend dependency implementation
5. integration or e2e tests

## Related Docs

- [ai-chat-deepseek.md](./ai-chat-deepseek.md)
- [../specs/agent-workspace-orchestration/spec.md](../specs/agent-workspace-orchestration/spec.md)
- [../changes/replace-node-backend-with-go-sqlite/design.md](../changes/replace-node-backend-with-go-sqlite/design.md)
