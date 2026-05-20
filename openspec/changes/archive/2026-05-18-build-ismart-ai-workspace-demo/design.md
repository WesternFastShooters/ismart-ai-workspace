## Context

This change turns the `ismart` demo into a chat-first AI workspace rather than a static PMO dashboard. The system must support three MVP flows in one interaction model:

1. bug query -> bug creation/assignment -> incremental dashboard update
2. knowledge question -> cited answer -> optional lightweight workspace card
3. revenue summary -> follow-up request for related projects -> appended project table

The implementation is intentionally frontend-led. There is no real backend in MVP; instead, IndexedDB simulates business entities, knowledge documents, workspace sessions, execution history, retrieval hits, and context anchors. The main constraints are:

- the demo must be stable enough for interviews
- the UI must feel dynamic without free-form AI-generated layout
- follow-up queries must reuse prior context instead of re-running as isolated chats
- tool execution and workspace changes must be explainable on screen
- write operations must not execute until the user explicitly approves them

Stakeholders are the demo presenter, interviewers, and future maintainers who may later replace local repositories with real `ismart` APIs.

## Goals / Non-Goals

**Goals:**
- Provide a dual-pane `chat + workspace` shell that can render business views from controlled commands.
- Support multiple persisted conversations while keeping exactly one active conversation in focus at a time.
- Normalize user inputs into typed intents, tool calls, workspace commands, and replayable patch operations.
- Keep workspace layout deterministic through templates and widget constraints instead of allowing arbitrary AI layout output.
- Preserve enough execution context to support follow-up questions and visible audit trails.
- Support a stable demo mode first, while leaving a path for future LLM-backed orchestration.

**Non-Goals:**
- Implement production-grade authorization, approvals, or multitenant data isolation.
- Build a generic RAG platform with embeddings, vector search, or model training loops.
- Support arbitrary domains beyond the MVP bug, knowledge, and revenue flows.
- Allow AI to generate custom JSX, CSS, or arbitrary visual structure.
- Deliver server-side APIs in this phase.

## Decisions

### 1. Use a layered architecture with explicit protocols

The system will be split into:
- presentation layer
- conversation/workspace state layer
- agent orchestration layer
- tool/repository layer
- workspace runtime layer
- local data layer

This keeps UI rendering, orchestration, and data access separated, making the demo easier to explain and later upgrade.

Alternatives considered:
- Put all logic directly in React components: rejected because it would make follow-up logic, tool execution, and workspace updates too tangled.
- Use a backend-first architecture: rejected for MVP because it adds setup cost and reduces demo portability.

### 2. Agent output is protocol-driven, not UI-driven

The orchestrator will emit a structured response containing:
- intent type
- plan steps
- tool calls
- optional citations
- optional pending approval payload
- workspace command
- assistant reply

The agent will not emit free-form layout instructions such as rows, columns, or styles. This enforces the “AI decides meaning, system decides structure” rule.

Alternatives considered:
- Let the model generate raw JSON layouts: rejected because it would make layout quality inconsistent and harder to validate.
- Let the model generate JSX: rejected for safety, determinism, and demo stability.

### 3. MVP uses dual agent modes: rule-first with LLM-ready extension

The initial implementation will use a deterministic orchestrator with keyword/rule-based routing and structured planning. The protocol and repository boundaries will be designed so a real LLM can later replace or augment the planner.

Alternatives considered:
- Start with real LLM only: rejected because model variability and network dependence would make the demo fragile.
- Skip LLM-readiness entirely: rejected because the interview story benefits from showing a clean upgrade path.

### 4. All write operations require an approval state before execution

Every mutation tool in MVP, including create and assign operations, will follow:

1. user request
2. agent proposes a structured write plan
3. system enters `awaiting_approval`
4. user explicitly approves
5. tool executes and writes data
6. workspace patch is applied

Approval can be triggered by a dedicated UI action or an explicit approval message such as “确认执行”.

Alternatives considered:
- Auto-execute all writes: rejected because it makes the demo feel unsafe and contradicts the desired enterprise interaction model.
- Require approval only for some write types: rejected for MVP because it introduces inconsistent rules and more state branches.

### 5. Workspace sessions are stateful and patchable

Each right-pane view will be represented by a `WorkspaceSession` with:
- id
- conversationId
- domain
- template
- widgets
- meta
- status

The MVP supports many persisted workspace sessions per conversation but exactly one visible active workspace per active conversation. The active workspace is the most recently activated workspace in the active conversation.

The reuse rules are fixed in MVP:
- bug query or approved bug action reuses the active bug workspace in the same conversation if it exists and is not archived; otherwise it creates a new bug workspace and activates it
- revenue summary query reuses the active revenue workspace in the same conversation if it exists and is not archived; otherwise it creates a new revenue workspace and activates it
- revenue follow-up query always patches the current active revenue workspace using the latest valid revenue anchor
- knowledge intent leaves the current workspace unchanged for chat-only answers, and creates a new `knowledge_brief` workspace only when the deterministic knowledge branching rule requires it
- cross-domain requests always activate a workspace in the target domain and leave prior workspaces persisted in history

Updates will be applied through a single normalized patch protocol:
- `replaceWidget`
- `appendWidgetItems`
- `appendRegionWidget`
- `removeWidget`
- `updateWorkspaceMeta`

`appendWidgetItems` is the only collection-growth operation for existing widgets. `appendRegionWidget` is the only operation that adds a new widget to the end of a region. There is no separate `insert` op in MVP.

Alternatives considered:
- Full rerender on every turn: rejected because it loses continuity and weakens the “AI workspace” experience.
- Treat workspace as stateless visualization output: rejected because follow-up queries need context retention.

### 6. Follow-up queries are anchored by explicit context records

The system will persist `ContextAnchor` records after every workspace-producing query and after every approved write action that creates or updates visible business entities. Each anchor ties a conversation turn to:
- conversation id
- workspace id
- domain
- relevant entity ids
- filters
- metric key or business scope

When resolving a follow-up query, the system will use the most recent valid anchor in the active conversation for the active workspace unless the user explicitly switches workspace context.

Alternatives considered:
- Infer follow-up context only from chat history text: rejected because it is too brittle and opaque.
- Always ask clarifying questions: rejected because it breaks the “continuous workspace” feel.

### 7. Knowledge answers use retrieval simulation with citations

Knowledge Q&A will use local `knowledge_docs` and simple retrieval heuristics to simulate RAG. The output must include citations with source title and snippet.

The knowledge branching rule is deterministic in MVP:
- chat-only if the answer is short-form guidance and has fewer than 2 citations
- `knowledge_brief` workspace if the answer has 2 or more citations, or if the user asks for steps, summary, checklist, learning path, or project-context breakdown

Alternatives considered:
- No citations: rejected because the knowledge story becomes much less credible.
- Full vector DB and embeddings: rejected for MVP complexity.

### 8. Layout is template-driven with constrained widget placement

The runtime will support three MVP templates:
- `bug_dashboard`
- `knowledge_brief`
- `revenue_dashboard`

Each template defines allowed regions and minimum widget composition. Widgets are business-semantic units, not low-level controls.

Examples:
- `bug_dashboard`: summary + main table + optional activity timeline
- `knowledge_brief`: summary card + citation list
- `revenue_dashboard`: summary + trend chart + appended related projects table on follow-up

Alternatives considered:
- One generic dashboard template: rejected because it would force widget-level layout guesswork.
- Completely fixed pages: rejected because the demo needs to show dynamic composition and patching.

### 9. Conversation list is lightweight but real

The left pane will include a persisted conversation list. MVP supports:
- multiple saved conversations
- one active conversation at a time
- conversation-scoped messages, workspaces, anchors, retrieval hits, and trace records

MVP does not support cross-conversation merging, sharing, or simultaneous active conversations.

Alternatives considered:
- Single conversation only: rejected because the UI already benefits from showing session persistence and makes the demo feel less like a real system.
- Full multi-tab conversation management: rejected because it adds unnecessary branching complexity.

### 10. Module decomposition and dependency boundaries are explicit

The implementation SHALL be organized into these primary modules:

- `app-shell`
  - owns top-level providers, page shell, and left/right pane composition
- `conversation-state`
  - owns active conversation id, conversation list, message stream, and pending approval state
- `workspace-state`
  - owns workspace sessions, active workspace selection, patch application, and workspace events
- `agent-orchestrator`
  - owns intent classification, execution-policy resolution, plan building, approval proposal generation, and workspace command emission
- `tool-registry`
  - maps approved structured tool calls to repository operations
- `repositories`
  - encapsulate IndexedDB data access for bugs, projects, revenue snapshots, knowledge docs, conversations, traces, and anchors
- `knowledge-retriever`
  - encapsulates retrieval heuristics and citation selection over knowledge docs
- `widget-registry`
  - maps widget schemas to React components
- `template-engine`
  - maps workspace templates and patch commands to regions and widget placement

Dependency rules are fixed:

- `app-shell` MAY depend on `conversation-state`, `workspace-state`, and presentational components only
- presentational components MUST NOT call repositories directly
- `agent-orchestrator` MAY depend on `tool-registry`, `conversation-state` actions, and `workspace-state` actions, but MUST NOT depend on widget implementations
- `tool-registry` MAY depend on `repositories` and `knowledge-retriever` only
- `knowledge-retriever` MAY depend on knowledge repositories only
- `widget-registry` and widget components MUST receive already-resolved data through props and MUST NOT call repositories directly in MVP
- `repositories` MUST NOT depend on orchestrator, workspace, or UI modules

This prevents cyclic implementations and stops downstream agents from smearing business logic across UI and storage layers.

### 11. Critical path is fixed before parallel work begins

The implementation order is fixed as follows:

1. freeze shared protocols and IDs
2. implement IndexedDB schema, seed data, and repositories
3. implement workspace-state and normalized patch engine
4. implement agent-orchestrator, approval state machine, and tool-registry
5. implement app-shell plus conversation/workspace panes
6. implement widgets and templates
7. wire vertical flows end to end
8. add verification suites by layer

Parallelization rules:

- After step 1, `app-shell` scaffolding and repository scaffolding MAY proceed in parallel
- After step 2, `knowledge-retriever` and `workspace-state` MAY proceed in parallel
- After step 3, widget presentation work MAY proceed in parallel with orchestrator work
- End-to-end bug, knowledge, and revenue flows MUST NOT be considered complete until steps 4, 5, and 6 are all complete
- Journey tests MUST NOT be written before integration wiring and stable test ids exist

This is the critical path for downstream agents:

`protocols -> repositories -> patch engine -> orchestrator/approval -> shell wiring -> vertical flows -> tests`

### 12. Verification strategy is part of the design, not a follow-up idea

Verification is required at four layers:

- `logic-unit`
  - intent classification
  - execution-policy mapping
  - approval state machine
  - context-anchor resolution
  - workspace patch reducer
  - knowledge branching rule
  - retrieval ranking or selection
- `component-unit`
  - conversation list
  - pending approval card
  - chat message stream states
  - workspace shell
  - bug table append rendering
  - knowledge brief rendering
  - revenue dashboard plus related-project table rendering
- `integration`
  - orchestrator -> tool-registry -> repositories
  - approved write -> mutation -> workspace patch
  - conversation switch -> workspace scope switch
  - revenue follow-up -> anchor lookup -> patch append
  - missing anchor -> safe clarification path
- `journey`
  - bug query -> propose create bug -> approve -> list patch update
  - bug query -> propose create bug -> reject/cancel -> no mutation
  - knowledge query -> chat-only answer with citations
  - knowledge query -> `knowledge_brief` render
  - revenue summary -> follow-up related projects -> appended table
  - conversation switch -> isolated message/workspace state

Readiness rules are fixed:

- `logic-unit` tests are expected as soon as the pure logic exists
- `component-unit` tests are expected once a component has stable props and visible states
- `integration` tests are expected once module bridges are wired with real stores/repositories
- `journey` tests are allowed only after stable test ids, fixtures, and integration wiring are present

## Risks / Trade-offs

- [Scope growth across many PMO domains] -> Mitigation: keep MVP to bug, knowledge, and revenue only; defer tasks, requirements, gantt, and risk workflows to later changes.
- [Rule-based orchestration feels less “AI” than a real model] -> Mitigation: keep protocol boundaries LLM-ready and expose visible planning/tool traces to preserve the AI narrative.
- [Knowledge retrieval quality is simplistic] -> Mitigation: frame it as local retrieval simulation and require citations for trust.
- [Workspace reuse logic becomes inconsistent] -> Mitigation: encode reuse rules by domain and intent instead of ad hoc component logic.
- [Too many widgets dilute execution quality] -> Mitigation: ship a small widget registry with high-signal business components only.
- [Approval flow adds extra state and UI complexity] -> Mitigation: use one uniform pending-approval state for all write actions in MVP.

## Migration Plan

This is a greenfield demo, so deployment is local rather than production rollout.

1. Initialize the frontend app shell and OpenSpec-guided implementation structure.
2. Add local IndexedDB schema and seed data.
3. Implement deterministic agent orchestration and tool execution.
4. Implement workspace runtime, templates, widgets, and patch persistence.
5. Validate the three MVP demo flows end to end.
6. Optionally add real LLM integration behind a feature flag or config switch.

Rollback strategy:
- If dynamic workspace updates prove unstable, the system can temporarily fall back to full workspace replacement while preserving the same protocols.
- If knowledge retrieval is noisy, the workspace card can be disabled and the answer can remain chat-only without breaking architecture.

## Open Questions

None for MVP. The interaction model, approval flow, workspace lifecycle, anchor lifecycle, patch protocol, and knowledge branching thresholds are fixed by this design.
