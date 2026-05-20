## ADDED Requirements

### Requirement: The system SHALL normalize each user turn into a structured orchestration result
The system SHALL process each user message into a structured result containing an intent classification, ordered plan steps, zero or more tool calls, an assistant reply, and an optional workspace command.

#### Scenario: Query turn produces orchestration output
- **WHEN** a user asks to view bug data or revenue data
- **THEN** the system returns a structured orchestration result with intent, plan steps, tool calls, and a workspace command

#### Scenario: Pure chat turn produces text-first output
- **WHEN** a user asks for general advice without requiring repository data or workspace rendering
- **THEN** the system returns a structured orchestration result with an assistant reply and no required workspace command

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
