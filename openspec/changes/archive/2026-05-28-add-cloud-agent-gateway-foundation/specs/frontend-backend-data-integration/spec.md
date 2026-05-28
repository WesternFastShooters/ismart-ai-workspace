## ADDED Requirements

### Requirement: The frontend SHALL consume cloud-agent runs through backend gateway contracts
The web app SHALL consume future cloud-agent interactions through backend gateway contracts for sessions, message submission, approvals, and run-stream events.

#### Scenario: Frontend cloud-agent mode submits through gateway
- **WHEN** the product enables the cloud-agent runtime for a conversation
- **THEN** the frontend submits turns and approval actions through the backend gateway contracts instead of calling the future agent process directly

### Requirement: The frontend SHALL treat streamed event payloads as the authoritative source for cloud-agent turn state
When a conversation runs through the backend cloud-agent gateway, the frontend SHALL derive visible token output, plan progress, approval UI, and terminal run state from streamed event payloads rather than ad hoc local inference.

#### Scenario: Controlled stream failure yields controlled UI state
- **WHEN** the gateway stream fails, disconnects, or ends with an explicit error event
- **THEN** the frontend surfaces a controlled retryable state instead of leaving the conversation indefinitely pending

### Requirement: The frontend SHALL render only backend-restricted render contracts for cloud-agent UI results
The frontend SHALL not interpret arbitrary cloud-agent UI trees and SHALL only render workbench results that arrive as backend-restricted render contracts or workspace patch events.

#### Scenario: Cloud-agent UI result stays inside workbench container rules
- **WHEN** the backend gateway emits a render contract for a requirement table, gantt, kanban, or similar workbench container
- **THEN** the frontend renders that result through the existing controlled workbench container system rather than by mounting arbitrary agent-defined UI code
