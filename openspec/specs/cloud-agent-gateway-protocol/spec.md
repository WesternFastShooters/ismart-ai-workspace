# cloud-agent-gateway-protocol Specification

## Purpose
Define the backend-owned session, run, stream, approval, and restricted-render protocol between the web app and the future cloud-agent runtime.

## Requirements
### Requirement: The backend SHALL expose a session-scoped gateway for cloud-agent runs
The system SHALL expose a backend-owned gateway that fronts the future cloud agent process and provides the web app with session-scoped run APIs instead of requiring the browser to connect directly to the agent runtime.

#### Scenario: Frontend starts a session through the backend gateway
- **WHEN** the web app begins a new cloud-agent conversation
- **THEN** it obtains a backend-owned session identifier and uses that session for later turn submissions and approvals

#### Scenario: Frontend submits a turn through the backend gateway
- **WHEN** the user sends either a natural-language turn or a slash-command turn
- **THEN** the frontend submits the normalized turn payload to the backend gateway rather than calling the future agent process directly

### Requirement: The gateway SHALL emit typed streamed run events
The backend gateway SHALL expose run progress as typed streamed events rather than only as a final text payload.

#### Scenario: Token and plan progress stream through one run
- **WHEN** a run produces both assistant text and multi-step execution progress
- **THEN** the frontend can consume typed events for tokens, plan state, and run completion from the same gateway run

#### Scenario: Tool and approval state stream through one run
- **WHEN** a run reaches a tool execution phase or enters an approval gate
- **THEN** the gateway emits typed events that let the frontend render tool progress and approval UI without inferring state from plain text

### Requirement: The gateway SHALL keep approvals backend-owned
Approval-gated mutations triggered by the future agent SHALL be represented as backend-owned approval state rather than browser-local implicit state.

#### Scenario: Approval request becomes an explicit backend resource
- **WHEN** a run proposes a write such as create or assign requirement/bug
- **THEN** the gateway exposes a stable approval identifier that the frontend can confirm or cancel through backend APIs

#### Scenario: Approval resolution resumes the run through the backend
- **WHEN** the user confirms or cancels the pending approval
- **THEN** the frontend sends the action to the backend gateway and the backend resumes or closes the run accordingly

### Requirement: The gateway SHALL normalize agent-emitted UI actions into restricted render contracts
If the future agent requests a workbench UI outcome, the backend gateway SHALL normalize that outcome into restricted render contracts or workspace patch events consumable by the AI workspace.

#### Scenario: Agent requests a requirement table render
- **WHEN** the future agent decides the user needs a requirement table
- **THEN** the backend gateway emits a restricted render contract that points to legal workbench container types and backend-validated query payloads

#### Scenario: Invalid free-form UI is not forwarded to the browser
- **WHEN** an agent-side adapter attempts to emit arbitrary UI structure outside the restricted render-contract surface
- **THEN** the backend rejects or sanitizes that output instead of forwarding arbitrary UI instructions to the frontend
