# frontend-backend-data-integration Specification

## Purpose
Define how the web app consumes backend-owned PMO data while keeping browser-local UI state responsibilities explicit.

## Requirements
### Requirement: The web app SHALL consume backend APIs through generated or validated contracts
The frontend SHALL retrieve primary business data through API client adapters backed by backend-owned OpenAPI or validated DTO contracts rather than by importing runtime-shared server types from TypeScript source.

#### Scenario: Frontend requirement query uses generated contract artifacts
- **WHEN** a user asks to display the requirement pool
- **THEN** the web app retrieves the requirement data through an API client shaped by generated or validated Go-backend contracts before rendering workspace slices

### Requirement: IndexedDB SHALL be narrowed to client-local state only
The frontend MAY keep IndexedDB for client-local state such as staged render state, local UI cache, or personal workbench local edits, but SHALL NOT use it as the authoritative store for business entities.

#### Scenario: Local workspace UI state remains browser-owned
- **WHEN** the user hides the temporary AI workbench or edits a saved local personal snapshot
- **THEN** the UI-local state may remain in browser persistence without reintroducing browser-owned business truth

### Requirement: Frontend orchestration SHALL preserve the current interaction model while the backend runtime changes
The browser-side orchestration flow SHALL continue to support staged render, same-topic append, approval-gated writes, and temporary-vs-persistent workbench behavior even though the backend is rewritten in Go.

#### Scenario: Approved bug creation still patches the active workspace through the Go backend
- **WHEN** a user approves a pending create-bug action
- **THEN** the frontend executes the Go-backed write through its API client and still applies the resulting workbench patch to the active topic composition

### Requirement: The frontend SHALL not silently degrade because of backend runtime replacement
If the Go backend is unavailable, misconfigured, or still booting, the frontend SHALL surface a controlled error, loading, or retry state rather than hanging indefinitely or resurrecting deprecated browser-owned business repositories.

#### Scenario: Greeting path shows controlled failure instead of indefinite spinner
- **WHEN** the user sends a message and the Go AI route is unavailable
- **THEN** the UI reports a retryable error state and does not leave the assistant indefinitely spinning without resolution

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
