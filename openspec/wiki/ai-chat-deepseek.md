# AI Chat And DeepSeek Flow

This page answers:

- How does chat UI reach the backend AI endpoint now?
- How does the phase-one cloud-agent gateway path reach the backend now?
- Where are `/api/ai/status` and `/api/ai/chat` implemented?
- Where is DeepSeek wired in?
- Which frontend files decide between deterministic replies and backend LLM calls?

## End-To-End Path

```txt
apps/web/src/pages/ai/workspace.tsx
  -> apps/web/src/shell/AppShell.tsx
  -> local path: apps/web/src/agent/orchestrator.ts
     -> pure chat: apps/web/src/agent/responseComposer.ts
     -> backend LLM runtime: apps/web/src/agent/llmRuntime.ts
  -> gateway path: apps/web/src/agent/gatewayRuntime.ts
     -> apps/web/src/api/pmoApi.ts
     -> POST /api/agent/sessions
     -> POST /api/agent/sessions/{sessionId}/runs/stream
     -> POST /api/agent/sessions/{sessionId}/approvals/{approvalId}/confirm|cancel
  -> AI text path: apps/web/src/api/pmoApi.ts
  -> POST /api/ai/chat
  -> apps/api/cmd/server/main.go
  -> apps/api/internal/http/router/router.go
  -> apps/api/internal/http/handlers/handlers.go
  -> apps/api/internal/agentgateway/service.go
  -> apps/api/internal/llm/client.go
  -> DeepSeek-compatible /chat/completions
```

## Frontend Entry Points

### 1. Route entry and app shell

Open first:

- `apps/web/src/pages/ai/workspace.tsx`
- `apps/web/src/shell/AppShell.tsx`

What to look for:

- `routeConversationId`
- `handleSubmit`
- `runOrchestrator`
- `shouldUseGateway`

Why it matters:

- page routing and active conversation selection start here
- `AppShell` is the runtime hub that persists messages, traces, approvals, and workspaces
- every chat submission passes through `AppShell` before any backend call happens
- phase-one `/command` turns and optional gateway-mode natural language turns are switched here

### 2. Browser orchestration decides whether LLM should be used

Open:

- `apps/web/src/agent/orchestrator.ts`
- `apps/web/src/agent/responseComposer.ts`
- `apps/web/src/agent/gatewayRuntime.ts`

What to look for:

- `pure_chat`
- `knowledge`
- `composePureChatReply`
- `composeKnowledgeReply`
- `buildAgentRunInput`
- `shouldUseGateway`
- `llmRuntime.isEnabled`

Why it matters:

- the browser still owns intent routing
- deterministic workbench flows stay in the orchestrator
- the gateway shell decides whether a turn stays local or goes through `/api/agent/*`
- pure chat and knowledge phrasing delegate to `responseComposer`, which may call the backend LLM

### 3. Frontend runtime wrapper for backend chat

Open:

- `apps/web/src/agent/llmRuntime.ts`
- `apps/web/src/api/pmoApi.ts`
- `apps/web/src/api/client.ts`

What to look for:

- `VITE_AGENT_MODE`
- `UMI_APP_AGENT_MODE`
- `baseUrl: '/api/ai/chat'`
- `pmoApi.llmChat`

Why it matters:

- `llmRuntime` gates whether the browser will call the backend at all
- `pmoApi.llmChat` builds the request body for `/api/ai/chat`
- `apiRequest` is the last frontend hop before the Go API

## Backend Entry Points

### 4. Process startup and route registration

Open:

- `apps/api/cmd/server/main.go`
- `apps/api/internal/config/env.go`
- `apps/api/internal/http/router/router.go`

What to look for:

- `config.Load()`
- `httprouter.New(env)`
- `llm.NewClient(env)`
- `r.Get("/api/ai/status", ...)`
- `r.Post("/api/ai/chat", ...)`

Why it matters:

- startup, env loading, and router construction are separate now
- the LLM client is instantiated once in router wiring
- AI endpoints are registered alongside the rest of the API surface

### 5. HTTP handler

Open:

- `apps/api/internal/http/handlers/handlers.go`
- `apps/api/internal/agentgateway/service.go`

What to look for:

- `type ChatRequest`
- `func AIStatus`
- `func AIChat`
- `func AgentRunStream`
- `func AgentApprovalConfirm`
- `client.Chat(...)`

Why it matters:

- request decoding and temperature defaults live here
- handler behavior is intentionally thin: validate, call client, serialize response
- backend returns `model`, `mode`, `isEnabled`, and optional `content`
- gateway handlers own SSE framing, approval endpoints, and mock-agent event normalization

### 6. DeepSeek-compatible client

Open:

- `apps/api/internal/llm/client.go`
- `apps/api/internal/config/env.go`

What to look for:

- `AGENT_MODE`
- `DEEPSEEK_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`
- `c.baseURL + "/chat/completions"`
- `isEnabled()`

Why it matters:

- this is the actual provider integration
- the backend, not the frontend, owns provider URL, API key, and concrete model
- `mock` mode and missing API key both disable live provider calls

## Mode Matrix

| Mode | Frontend behavior | Backend behavior |
| --- | --- | --- |
| `mock` | `llmRuntime.chat()` returns `null`; UI falls back to deterministic copy | `client.Status().IsEnabled` is `false`; `/api/ai/chat` returns metadata without provider content |
| `hybrid` | frontend may call backend for pure chat and knowledge phrasing | backend calls DeepSeek only when `DEEPSEEK_API_KEY` is present |
| `deepseek` | frontend still calls the same `/api/ai/chat` endpoint | backend uses the configured live DeepSeek-compatible endpoint |

## Key Grep Keywords

Use these before broad scanning:

- `/api/ai/chat`
- `/api/ai/status`
- `/api/agent/sessions`
- `/api/agent/commands`
- `runOrchestrator`
- `shouldUseGateway`
- `composePureChatReply`
- `composeKnowledgeReply`
- `llmRuntime`
- `config.Load`
- `llm.NewClient`
- `chat/completions`
- `DEEPSEEK_`

## Good Debugging Path

If "chat UI does not talk to DeepSeek" or "agent response path is unclear", read in this order:

1. `apps/web/src/shell/AppShell.tsx`
2. `apps/web/src/agent/gatewayRuntime.ts`
3. `apps/web/src/agent/orchestrator.ts`
4. `apps/web/src/agent/responseComposer.ts`
5. `apps/web/src/agent/llmRuntime.ts`
6. `apps/web/src/api/pmoApi.ts`
7. `apps/api/internal/config/env.go`
8. `apps/api/internal/http/router/router.go`
9. `apps/api/internal/http/handlers/handlers.go`
10. `apps/api/internal/agentgateway/service.go`
11. `apps/api/internal/llm/client.go`
12. `apps/api/internal/llm/client_test.go`
13. `apps/api/tests/integration/router/router_integration_test.go`

## Related Specs And Design Docs

- [../specs/backend-api-persistence/spec.md](../specs/backend-api-persistence/spec.md)
- [../specs/agent-workspace-orchestration/spec.md](../specs/agent-workspace-orchestration/spec.md)
- [../specs/frontend-backend-data-integration/spec.md](../specs/frontend-backend-data-integration/spec.md)
- [../changes/replace-node-backend-with-go-sqlite/design.md](../changes/replace-node-backend-with-go-sqlite/design.md)
