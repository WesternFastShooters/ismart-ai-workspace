## ADDED Requirements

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
