# AI Chat And DeepSeek Flow

This page answers:

- How does chat UI reach the backend AI agent?
- Where is `/api/ai/chat` implemented?
- Where is DeepSeek wired in?
- Which files matter for pure chat versus knowledge answer composition?

## End-To-End Path

```txt
apps/web chat UI
  -> browser orchestrator decides whether this turn is pure_chat or knowledge
  -> llmRuntime calls frontend API adapter
  -> POST /api/ai/chat
  -> Go router
  -> Go handler
  -> internal/llm Client.Chat()
  -> DeepSeek-compatible /chat/completions endpoint
```

## Frontend Entry Points

### 1. Browser orchestration decides whether LLM should be used

Open first:

- `apps/web/src/agent/orchestrator.ts`
- `apps/web/src/agent/responseComposer.ts`

What to look for:

- `pure_chat`
- `knowledge`
- `composePureChatReply`
- `composeKnowledgeReply`
- `llmRuntime.isEnabled`

Why it matters:

- pure chat answers are composed here
- knowledge answers also pass through here after local retrieval
- the frontend decides whether a turn becomes workspace rendering or plain chat

### 2. Frontend runtime wrapper for backend chat

Open:

- `apps/web/src/agent/llmRuntime.ts`
- `apps/web/src/api/pmoApi.ts`

What to look for:

- `VITE_AGENT_MODE`
- `baseUrl: '/api/ai/chat'`
- `pmoApi.llmChat`

Why it matters:

- `llmRuntime` gates chat behavior in the browser
- `mock` mode short-circuits backend LLM calls
- the actual HTTP request body is built in `pmoApi.llmChat`

## Backend Entry Points

### 3. Route registration

Open:

- `apps/api/internal/http/router/router.go`

What to look for:

- `llm.NewClient(env)`
- `r.Get("/api/ai/status", ...)`
- `r.Post("/api/ai/chat", ...)`

Why it matters:

- this is where the Go runtime wires the LLM client into HTTP handlers

### 4. HTTP handler

Open:

- `apps/api/internal/http/handlers/handlers.go`

What to look for:

- `type ChatRequest`
- `func AIChat`
- `client.Chat(...)`

Why it matters:

- request validation and default temperature live here
- handler returns the frontend-safe response payload

### 5. DeepSeek-compatible client

Open:

- `apps/api/internal/llm/client.go`
- `apps/api/internal/config/env.go`

What to look for:

- `AGENT_MODE`
- `DEEPSEEK_API_KEY`
- `DEEPSEEK_BASE_URL`
- `DEEPSEEK_MODEL`
- `c.baseURL + "/chat/completions"`

Why it matters:

- this is the actual provider integration
- `isEnabled()` decides whether live provider calls are allowed
- provider errors are normalized here before reaching the frontend

## Mode Matrix

| Mode | Frontend behavior | Backend behavior |
| --- | --- | --- |
| `mock` | `llmRuntime.chat()` returns `null` and browser falls back to deterministic copy | backend client reports disabled unless called directly |
| `hybrid` | frontend may call backend for pure chat and knowledge phrasing | backend uses DeepSeek only when `DEEPSEEK_API_KEY` is present |
| `deepseek` | frontend still calls the same `/api/ai/chat` endpoint | backend uses live DeepSeek-compatible endpoint when configured |

## Key Grep Keywords

Use these before broad scanning:

- `/api/ai/chat`
- `/api/ai/status`
- `llmRuntime`
- `composePureChatReply`
- `composeKnowledgeReply`
- `AIChat`
- `NewClient(env)`
- `chat/completions`
- `AGENT_MODE`
- `DEEPSEEK_`

## Good Debugging Path

If "chatui does not talk to DeepSeek" or "agent response path is unclear", read in this order:

1. `apps/web/src/agent/llmRuntime.ts`
2. `apps/web/src/api/pmoApi.ts`
3. `apps/api/internal/http/router/router.go`
4. `apps/api/internal/http/handlers/handlers.go`
5. `apps/api/internal/llm/client.go`
6. `apps/api/internal/config/env.go`
7. `apps/api/internal/llm/client_test.go`
8. `apps/api/internal/http/router/router_integration_test.go`

## Related Specs And Design Docs

- [../specs/backend-api-persistence/spec.md](../specs/backend-api-persistence/spec.md)
- [../specs/agent-workspace-orchestration/spec.md](../specs/agent-workspace-orchestration/spec.md)
- [../changes/replace-node-backend-with-go-sqlite/design.md](../changes/replace-node-backend-with-go-sqlite/design.md)
