# agent-workspace-orchestration Specification

## Purpose
Define how each user turn is normalized into orchestration output, how render contracts are emitted, and how approval-gated write actions affect visible workspace state.

## Requirements
### Requirement: The system SHALL normalize each user turn into a structured orchestration result
The system SHALL process each user message into a structured result containing an intent classification, ordered plan steps, zero or more tool calls, an assistant reply, and an optional render contract that declares whether the turn is chat-only, manually playable, or immediately applicable to the active workbench.

Renderable protocol workbench turns SHALL be considered mountable only after their candidate widget schemas have resolved into successful slice payloads. A turn MAY still be renderable in intent, but it SHALL NOT emit a visible protocol widget patch until query resolution succeeds.

#### Scenario: Query turn produces a playable render contract
- **WHEN** a user asks to view the requirement pool while no workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=manual_play`

#### Scenario: Open-workbench follow-up produces an immediate render contract
- **WHEN** a user continues an active requirement-pool topic while the workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=immediate_apply`

#### Scenario: Pure chat turn produces no render contract
- **WHEN** a user asks for general PMO guidance without requiring data slices
- **THEN** the system returns an assistant reply with no required render contract

#### Scenario: Unresolved protocol widget does not become a visible render result
- **WHEN** the orchestrator identifies a protocol widget candidate but query resolution exhausts retries without successful data fetch
- **THEN** the system returns the turn as non-mountable and does not emit a visible widget patch for that candidate

### Requirement: The system SHALL gate all write actions behind explicit approval
The system SHALL not execute any mutation tool until the user explicitly approves the proposed write action. Before approval, the system SHALL present the intended action parameters and enter an `awaiting_approval` state for the active conversation.

#### Scenario: Mutation request enters approval state
- **WHEN** a user asks to create or assign a bug
- **THEN** the system presents the proposed write action and does not execute the mutation until approval is received

#### Scenario: Approved mutation proceeds to execution
- **WHEN** the user explicitly approves a pending write action
- **THEN** the system executes the queued mutation tools and emits the resulting workspace updates

### Requirement: The system SHALL allow only one pending approval per conversation
The system SHALL allow at most one pending write approval in a conversation at any time. If a pending approval already exists, the system SHALL require the user to approve or cancel it before accepting another write proposal in that conversation.

#### Scenario: Second write request is blocked by existing pending approval
- **WHEN** a user issues a new write request while another write request is still awaiting approval in the same conversation
- **THEN** the system preserves the existing pending approval and asks the user to approve or cancel it first

### Requirement: The system SHALL support explicit approval cancellation
The system SHALL allow the user to cancel a pending write approval, and cancellation SHALL clear the pending mutation without modifying business data.

#### Scenario: Pending approval is cancelled
- **WHEN** the user cancels a pending write action
- **THEN** the system removes the pending approval state and does not execute any mutation or workspace write patch

### Requirement: The system SHALL apply execution policy by intent type
The system SHALL map each intent type to an execution policy that determines whether tool calls are required, whether a workspace update is required, and whether an existing workspace may be reused.

#### Scenario: Knowledge intent is allowed to answer without main workspace creation
- **WHEN** a user asks a knowledge-oriented question that can be answered from local knowledge documents
- **THEN** the system applies the deterministic knowledge branching rule to either answer in chat only or render a lightweight knowledge workspace card

#### Scenario: Follow-up query requires workspace reuse eligibility
- **WHEN** a user asks a follow-up question tied to a prior revenue or bug result
- **THEN** the system evaluates the workspace reuse policy before emitting a patch command

### Requirement: The system SHALL maintain one active workspace per active conversation
The system SHALL allow multiple persisted workspaces inside a conversation, but exactly one workspace SHALL be active and visible for the active conversation at any time.

#### Scenario: Cross-domain request creates and activates a new workspace
- **WHEN** a user switches from a bug flow to a revenue or knowledge flow
- **THEN** the system creates or activates the matching workspace and marks it as the only active visible workspace for that conversation

#### Scenario: Same-domain follow-up reuses current active workspace
- **WHEN** a user continues a compatible bug or revenue flow in the same conversation
- **THEN** the system targets the current active workspace for reuse or patching

### Requirement: The system SHALL maintain multiple persisted conversations with one active conversation at a time
The system SHALL persist multiple conversations, but exactly one conversation SHALL be active and interactive at any time. Messages, workspaces, anchors, retrieval hits, and execution traces SHALL be scoped to their owning conversation.

#### Scenario: Switching conversation changes interaction scope
- **WHEN** a user activates a different saved conversation
- **THEN** the system switches the visible messages and active workspace context to that conversation only

### Requirement: The system SHALL use stable identifiers in workspace commands and patches
The system SHALL address workspaces, regions, widgets, events, and anchors through stable identifiers rather than by display order or implicit array position.

#### Scenario: Patch targets widget by identifier
- **WHEN** the system appends items to an existing widget or removes a widget
- **THEN** the patch command targets the widget by its stable identifier

### Requirement: The system SHALL preserve context anchors for follow-up queries
The system SHALL persist a context anchor after every workspace-producing query and after every approved write action that produces visible business entities, including the conversation id, workspace id, domain, active filters, and relevant business entities.

#### Scenario: Revenue summary stores a reusable anchor
- **WHEN** the system renders a revenue summary workspace
- **THEN** it stores a context anchor that can be used by a later related-projects follow-up

#### Scenario: Approved write that updates a visible entity stores an anchor
- **WHEN** the system completes an approved bug creation and updates the active bug workspace
- **THEN** it stores or refreshes a context anchor for that workspace state

#### Scenario: Missing anchor prevents unsafe follow-up execution
- **WHEN** a follow-up query cannot be resolved to a valid context anchor
- **THEN** the system requests clarification or declines to issue a workspace patch

### Requirement: The system SHALL record replayable workspace events
The system SHALL persist each workspace creation, patch, replacement, or archive operation as a replayable event linked to the active conversation or workspace.

#### Scenario: Patch update writes an event record
- **WHEN** the system appends a related projects table or appends a created bug row into an active workspace
- **THEN** it stores a workspace event describing the operation payload and timestamp

### Requirement: The system SHALL expose execution trace information to the UI
The system SHALL make planning steps, tool execution results, and workspace update status available for display in the chat interface.

#### Scenario: Tool call progress is visible
- **WHEN** the system runs bug query or knowledge retrieval tools
- **THEN** the UI can display the current planning or execution status for that turn

#### Scenario: Pending approval is visible
- **WHEN** the system is waiting for user approval on a write action
- **THEN** the UI can display the pending approval state and the proposed action details

### Requirement: The system SHALL persist execution trace and retrieval records in structured storage
The system SHALL persist tool execution traces, workspace events, and knowledge retrieval-hit records in dedicated structured storage scoped to a conversation.

#### Scenario: Retrieval hit is stored independently
- **WHEN** a knowledge query returns matching documents
- **THEN** the system stores a retrieval-hit record separate from the message text payload

### Requirement: The system SHALL stage hidden-state renderable turns instead of auto-opening them
If the workbench is not open at the time a renderable result is produced, the orchestration layer SHALL emit a staged render contract and SHALL NOT treat the turn as an automatic workbench activation.

#### Scenario: Hidden state preserves explicit activation
- **WHEN** the user previously hid the workbench and then asks for a project dashboard
- **THEN** the system emits a staged render contract for that dashboard and waits for explicit play instead of reopening the workbench automatically

#### Scenario: Play targets the clicked staged turn
- **WHEN** multiple staged renderable assistant turns exist while the workbench is hidden
- **THEN** clicking `play` on one message activates the exact render contract attached to that message

### Requirement: The system SHALL attach topic identity to every renderable contract
Every renderable contract SHALL include stable topic metadata so the UI runtime can deterministically decide whether to patch, append, remove, or replace slices.

#### Scenario: Same-topic form append carries topic metadata
- **WHEN** a user asks to create a requirement while the requirement-pool topic is active
- **THEN** the render contract carries the same `topicKey` as the visible requirement-pool topic and requests an append-style slice operation

#### Scenario: Cross-topic dashboard replace carries a new topic key
- **WHEN** a user switches from a requirement-pool topic to a project-dashboard topic
- **THEN** the render contract carries a different `topicKey` and requests replacement of the visible composition

### Requirement: Business-domain tool execution SHALL go through backend-facing adapters
The browser-side orchestrator MAY remain in the web app for MVP, but every business-domain read or write tool for bugs, requirements, revenue, and knowledge SHALL execute through typed backend API adapters rather than directly querying browser-owned business repositories.

Protocol-driven widget reads SHALL pass through the backend query-resolution path before becoming visible workspace slices.

#### Scenario: Query orchestration uses backend adapters
- **WHEN** the user asks to display the requirement pool or a revenue summary
- **THEN** the orchestrator resolves the intent and obtains business data through backend API clients instead of Dexie-backed business repositories

#### Scenario: Approved write orchestration uses backend adapters
- **WHEN** the user approves a pending create-bug action
- **THEN** the orchestrator executes the mutation through a backend API adapter and consumes the API response as the source for the resulting workspace patch

#### Scenario: Protocol widget mount waits for backend query resolution
- **WHEN** the orchestrator produces a protocol data-grid widget candidate for the active workbench
- **THEN** it waits for the backend-backed query resolution result and mounts the widget only if the slice payload resolves successfully

### Requirement: Orchestration persistence SHALL stay split between business truth and UI-local state
Business entities SHALL be read from and written to the backend source of truth, while UI-local orchestration state such as staged render visibility, selected widget ids, or personal workbench edit affordances MAY remain browser-local in this migration.

#### Scenario: Workbench visibility remains local while slice data is server-owned
- **WHEN** the user hides the AI workbench and later reopens a staged renderable turn
- **THEN** the visibility state may come from browser-local persistence, but the business slice data still originates from backend-owned entities and typed API responses

### Requirement: Workspace patches after writes SHALL use backend canonical payloads
When a write is approved and executed, the resulting workspace patch SHALL be computed from the canonical entity payload returned by the backend rather than from speculative client-side objects.

#### Scenario: Bug list patch uses persisted backend row
- **WHEN** a create-bug request succeeds
- **THEN** the appended or replaced bug table row uses the id, assignment fields, and timestamps returned by the backend write response

### Requirement: Turn orchestration SHALL support backend-streamed run events as a first-class source
The system SHALL support orchestration results arriving as backend-streamed run events in addition to any temporary browser-local orchestration path used during migration.

#### Scenario: Frontend renders a turn from backend-streamed events
- **WHEN** the active runtime for a conversation uses the backend cloud-agent gateway
- **THEN** the visible assistant turn, progress UI, approvals, and renderable workbench actions are driven from the streamed run events rather than from a browser-only orchestration function result

### Requirement: Renderable turns from the cloud-agent gateway SHALL still respect staged-play semantics
Backend-streamed renderable turns SHALL keep the same staged-play versus immediate-apply behavior already defined for the AI workspace.

#### Scenario: Hidden workbench receives a staged render contract from the gateway
- **WHEN** the workbench is hidden and a backend-streamed run emits a render contract
- **THEN** the frontend stages that renderable turn for explicit play instead of auto-opening the workbench

### Requirement: Approval state from the cloud-agent gateway SHALL integrate with the existing per-conversation approval model
The system SHALL continue to enforce one pending approval per conversation even when approval state originates from a backend-streamed run.

#### Scenario: Gateway approval blocks later writes in the same conversation
- **WHEN** a backend-streamed run has already created a pending approval for the active conversation
- **THEN** a later write-proposing turn in that conversation is blocked until that approval is confirmed or cancelled
