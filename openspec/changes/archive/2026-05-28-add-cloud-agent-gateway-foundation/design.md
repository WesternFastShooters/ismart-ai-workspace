## Context

The current product shape already has several primitives that are useful for a future agent runtime: staged render contracts, approval-gated writes, backend-owned workbench query/delta APIs, and a typed workspace model. What it does not have yet is a stable outer shell for a separate cloud agent process.

The intended future topology is:

```txt
web frontend -> backend service/gateway -> cloud agent process
                                  \-> PMO domain services / workbench query / delta / auth / audit
```

That means the next safe step is not to build the full agent, but to define how the frontend talks to the backend gateway, how the backend talks to the future agent, and how controlled UI/render/progress events are emitted back into the AI workspace.

## Goals / Non-Goals

**Goals:**
- Define a session/run protocol between frontend and backend for future cloud-agent turns.
- Define a typed streamed-event model that supports token output, plan state, approvals, tool execution, render contracts, and terminal status.
- Define how slash commands are registered, submitted, and normalized without putting business execution logic in the browser.
- Define the restricted render-contract model for genUI so the backend remains the compiler of legal workbench payloads and queries.
- Clarify the division of responsibility between frontend, backend service, and agent process.
- Implement the backend/frontend shell in this phase so a mock agent or rule executor can validate the integration path before the real agent exists.

**Non-Goals:**
- Implement the cloud agent core, planner, memory engine, or subagent runtime.
- Choose a specific LLM vendor or finalize prompt strategies for the future agent.
- Replace the current browser orchestrator in one step.
- Allow arbitrary agent-generated React trees or arbitrary backend-bypassing business writes.
- Deliver production-grade memory, subagent scheduling, MCP routing, or planner internals in this phase.

## Decisions

### 1. Use a two-process model with the backend as the only frontend-facing entrypoint

The frontend SHALL only talk to the backend service, never directly to the future cloud agent process.

Rationale:
- keeps auth, audit, approval, and PMO-domain policy centralized
- lets the backend present one stable API even if the agent runtime changes
- avoids exposing MCP/tool execution topology to the browser

Alternatives considered:
- Frontend directly calls agent process: rejected because it fragments auth, audit, and business-policy enforcement.
- Agent process directly writes PMO data: rejected because it would bypass backend-owned validation and workbench-query conventions.

### 2. Use SSE as the phase-one run stream transport

Phase one SHALL use Server-Sent Events for streamed run output between frontend and backend.

Rationale:
- fits the current browser runtime and the one-way progressive event model needed in this phase
- is simpler than WebSocket while the gateway contract is still being stabilized
- makes event framing explicit instead of relying on ad hoc chunk parsing

Implementation constraint:
- streaming endpoints SHALL NOT be subject to the existing generic 30-second timeout middleware
- the semantic event contract SHALL remain transport-agnostic so a later transport migration is still possible

Alternatives considered:
- Chunked HTTP without SSE framing: rejected for phase one because explicit event framing is weaker and frontend consumption is more error-prone.
- WebSocket: rejected for phase one because bidirectional socket lifecycle complexity is unnecessary before the outer shell is validated.

### 3. Model each interaction as a session-scoped run with a typed event stream

Each frontend turn to the backend gateway will create or extend a session and produce a run whose output is consumed as a stream of typed events rather than a plain text response only.

Representative event families:
- `message_token`
- `message_done`
- `plan_started`
- `plan_step_updated`
- `tool_call_started`
- `tool_call_finished`
- `approval_requested`
- `approval_resolved`
- `render_contract_emitted`
- `workspace_patch_emitted`
- `error`
- `run_finished`

Rationale:
- supports Manus-like progressive UX without binding the frontend to a specific agent core
- allows the same turn to drive text, approval cards, plan visualization, and workbench updates
- gives the backend a place to normalize future agent output into stable UI events

Alternatives considered:
- Plain text streaming only: rejected because it cannot express approvals, plan state, or controlled genUI actions cleanly.
- One final JSON response after the whole run: rejected because it removes the interactive experience and hides progress.

### 4. Keep phase-one session and run persistence intentionally shallow

Phase one SHALL keep the existing frontend conversation and workspace persistence model as the primary local UX history, while backend-owned agent sessions and runs are persisted only to the extent needed for active approval handling, terminal run status, and integration-test observability.

Specifically for phase one:
- frontend `conversationId` remains the UI-local conversation anchor
- backend `sessionId` and `runId` are gateway runtime identifiers, not yet the canonical long-term chat-history model
- backend persistence MAY be partial and replay-oriented, but it SHALL support pending approvals, terminal run state, and deterministic integration verification

Rationale:
- avoids blocking the shell migration on a full cloud-agent history model
- lets the frontend keep working with the current Dexie/Zustand conversation storage while the gateway is introduced
- keeps the design aligned with the explicit phase-one scope

Alternatives considered:
- Immediately making backend sessions the only source of truth for all chat/workspace history: rejected for phase one because it would force a much larger migration than this change intends.

### 5. Keep slash-command parsing shallow in the frontend

The frontend may detect slash-command syntax and provide autocomplete/help, but it SHALL NOT own business semantics such as direct create/assign execution rules. The browser submits normalized command envelopes to the backend gateway, which will resolve them through command metadata and future agent/backend execution.

Rationale:
- keeps business rules and approval policy in the backend
- allows command behavior to evolve without redeploying parser logic into many UI branches
- makes `/command` and natural-language turns share most of the same run pipeline

Alternatives considered:
- Frontend directly maps `/create-requirement` to PMO APIs: rejected because it duplicates business intent resolution and approval policy in the browser.

### 6. Keep genUI restricted to backend-compiled render contracts

The future agent may request a UI outcome, but it SHALL NOT emit arbitrary React or unconstrained UI JSON. The backend compiles approved high-level UI intent into legal render contracts, query schemas, and slice payloads consumable by the existing AI workspace.

Rationale:
- preserves the existing query-resolution and workbench-contract discipline
- prevents “UI shell rendered but data missing” failure modes
- lets backend validation and query compilation stay authoritative

Alternatives considered:
- Agent emits free-form UI trees: rejected because it weakens validation and breaks current workbench guarantees.
- Frontend compiles agent UI intent itself: rejected because backend owns query legality, data truth, and policy.

### 7. Introduce a mock-agent IR between the mock adapter and the backend gateway

The phase-one mock agent adapter SHALL NOT emit final frontend UI payloads directly. Instead, it SHALL emit backend-consumable run events and high-level execution intents, and the backend gateway remains responsible for converting those results into approvals, render contracts, and workspace patches.

In phase one this IR is expected to cover:
- assistant message token/done events
- plan-step events
- tool or command execution events
- approval proposal intents
- high-level UI intents such as “show requirement table” rather than arbitrary UI trees

Rationale:
- preserves backend ownership of approval policy and render compilation
- keeps the future real agent and the phase-one mock adapter aligned to the same outer contract shape
- avoids making the mock adapter a hidden copy of frontend rendering logic

Alternatives considered:
- Mock adapter directly emits final render contracts: rejected because it collapses backend policy and compilation responsibilities into the mock layer.

### 8. Centralize approval as a backend gateway state machine

All approval-gated writes, whether triggered by slash command, natural language, tool, skill, or subagent, SHALL pass through one backend-owned approval model.

Rationale:
- one UX model for create/assign/mutate actions
- approval history and audit become backend-owned
- future agent implementations can vary without changing how writes are authorized

### 9. Narrow the phase-one command set to already supportable PMO capabilities

Phase one SHALL only promise slash-command flows that can already be backed by current backend capabilities or by minimal gateway composition over existing APIs and workbench delta paths.

The initial mandatory phase-one command set is:
- read/query commands that render existing PMO containers, such as showing requirements or bugs
- create-bug through the existing backend bug-create capability
- requirement update or assign-style commands that can be expressed through the existing workbench delta and requirement-update path

The following are explicitly out of scope for phase one unless a separate backend business capability is added first:
- create requirement as a brand-new backend business operation
- assign bug as a new standalone backend write flow outside current supported operations

Rationale:
- prevents the outer-shell change from silently expanding into unrelated PMO business-capability implementation
- keeps mock-agent integration tests aligned to real backend support boundaries

### 10. Build the outer shell first with a mock or rule-driven agent adapter

Implementation will be phased:
1. agent gateway + typed event contracts
2. slash command registry + approval/render integration
3. frontend/backend adaptations that consume and emit those contracts
4. mock or deterministic adapter that exercises the shell in integration tests
5. future real cloud agent process plugs into the same gateway contract

Rationale:
- validates frontend/backend contracts before core-agent complexity arrives
- supports the “rural encirclement” strategy the team wants

## Risks / Trade-offs

- [Risk] Event schema grows too ad hoc as more agent features are added. → Mitigation: define event families and stable top-level fields now, keep feature-specific payloads nested and versionable.
- [Risk] Frontend becomes coupled to one transport such as SSE prematurely. → Mitigation: keep the semantic event schema transport-agnostic even though SSE is the chosen phase-one transport.
- [Risk] Backend gateway turns into a thin proxy with no policy ownership. → Mitigation: keep approval, audit, command registry, render compilation, and PMO capability access backend-owned.
- [Risk] Slash commands and natural-language turns diverge into two separate systems. → Mitigation: require both to produce the same run envelope and consume the same event stream.
- [Risk] Free-form genUI pressure returns once the real agent arrives. → Mitigation: encode restricted render-contract requirements in specs before agent implementation starts.
- [Risk] Phase-one shell scope expands into missing PMO business operations. → Mitigation: freeze the initial command set to already supportable backend capabilities and treat broader PMO operations as follow-up changes.

## Migration Plan

1. Add shared protocol definitions for sessions, runs, input envelopes, event streams, command metadata, and approval actions.
2. Add backend gateway endpoints and frontend/backend wiring for those contracts, including SSE-specific handling outside the generic request-timeout path.
3. Add a mock adapter that emits deterministic run events and high-level execution intents for the narrow phase-one command set.
4. Add frontend event-stream consumption and slash-command input handling while preserving current local orchestrator behavior behind a feature boundary.
5. Verify the full integration path with the mock adapter while keeping frontend local conversation history as the primary UX history model.
6. Introduce the real cloud agent process behind the same gateway contract after the outer shell is stable.

Rollback strategy:
- keep the current browser orchestrator path available while the gateway path is incomplete
- gate the new runtime behind a frontend/backend feature flag or route-level mode switch

## Open Questions

- Should command metadata be fetched lazily per input focus or preloaded at app boot?
- What is the smallest backend persistence window needed for reconnect or replay in phase one SSE streams?
- Which concrete requirement-update slash command names should be exposed first in the UX?
