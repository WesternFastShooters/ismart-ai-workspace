## ADDED Requirements

### Requirement: Phase-one cloud-agent gateway work SHALL define mandatory unit and integration coverage
The project SHALL treat the phase-one cloud-agent gateway shell as incomplete unless its unit and integration coverage inventory is explicitly defined before implementation proceeds.

#### Scenario: Verification inventory is documented before shell implementation
- **WHEN** the project begins implementing the phase-one cloud-agent gateway shell
- **THEN** OpenSpec records the required unit and integration scenario inventory for the gateway, mock adapter, frontend stream consumption, approvals, and render-contract closure paths

### Requirement: Unit coverage SHALL validate deterministic shell logic without network dependency
The phase-one cloud-agent gateway change SHALL include unit coverage for deterministic parsing, event reduction, approval-state transitions, mock-agent intent conversion, and restricted render-contract compilation rules.

#### Scenario: Pure shell logic is covered at unit scope
- **WHEN** the phase-one shell introduces deterministic logic such as slash-command parsing, SSE event framing, run-state reduction, approval transition rules, or mock-agent intent normalization
- **THEN** those behaviors are covered by unit tests rather than being left only to broad integration tests

### Requirement: Integration coverage SHALL prove streamed response plus genUI closure
The phase-one cloud-agent gateway change SHALL include integration coverage that proves a user turn can enter through the frontend, stream progressive agent output, emit a restricted render contract, fetch backend data for that contract, and render a visible workbench UI that can complete supported write interactions back through the backend.

#### Scenario: Natural-language run streams text and mounts a valid workbench
- **WHEN** the user sends a natural-language message that the mock agent resolves into a visible PMO workbench result
- **THEN** the integration suite proves token streaming, render-contract emission, backend data fetch, and visible UI rendering all succeed through the frontend -> backend gateway -> mock agent -> backend data path

#### Scenario: Slash-command run streams text and exercises the same shell
- **WHEN** the user sends a supported slash command through the AI input
- **THEN** the integration suite proves the command follows the same session/run stream, approval, render-contract, and backend-service handling path as the natural-language flow

### Requirement: Integration coverage SHALL prove supported UI interaction closure after render
The phase-one cloud-agent gateway change SHALL include integration coverage that proves at least one supported rendered UI can emit a user interaction, send the correct backend request, be accepted by the backend service, and refresh the visible UI from backend truth.

#### Scenario: Rendered requirement UI edits round-trip through backend truth
- **WHEN** a rendered requirement workbench UI supports an edit interaction in the phase-one command set
- **THEN** the integration suite proves the UI interaction emits the correct backend request, the backend accepts it, and the visible UI refreshes from backend truth rather than a client-only optimistic state
