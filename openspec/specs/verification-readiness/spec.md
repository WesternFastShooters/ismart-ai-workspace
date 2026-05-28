# verification-readiness Specification

## Purpose
Define the minimum verification layers, integration bridges, and full-stack journey coverage required for this chat-first PMO workspace system.

## Requirements
### Requirement: The system SHALL define verification layers by responsibility
The project SHALL define required verification at the `logic-unit`, `component-unit`, `integration`, and `journey` layers so downstream agents know which behavior belongs to which test layer.

#### Scenario: Pure decision logic maps to logic-unit tests
- **WHEN** a behavior is implemented as pure logic such as intent classification, execution-policy mapping, approval-state transitions, context-anchor resolution, patch reduction, or knowledge branching
- **THEN** the project treats it as required `logic-unit` coverage

#### Scenario: Visible isolated UI maps to component-unit tests
- **WHEN** a behavior is primarily expressed through a single public UI surface such as a pending approval card, conversation list, workspace shell, or knowledge brief
- **THEN** the project treats it as required `component-unit` coverage

### Requirement: The system SHALL define required integration coverage for module bridges
The project SHALL verify the bridges between orchestrator, repositories, approval state, anchors, and workspace patching at the integration layer.

#### Scenario: Approved write flow is covered as integration
- **WHEN** the approved bug creation flow is implemented
- **THEN** the project covers orchestrator -> tool execution -> repository write -> workspace patch as an `integration` test path

#### Scenario: Missing anchor path is covered as integration
- **WHEN** the revenue follow-up path is implemented
- **THEN** the project covers the missing-anchor safe-failure path as an `integration` test path

### Requirement: The system SHALL define mandatory journey flows before end-to-end generation
The project SHALL treat the following user-visible flows as mandatory `journey` scenarios once the system is integration-ready:

- bug query -> propose create bug -> approve -> list patch update
- bug query -> propose create bug -> reject/cancel -> no mutation
- knowledge query -> chat-only answer with citations
- knowledge query -> `knowledge_brief` render
- revenue summary -> follow-up related projects -> appended table
- conversation switch -> isolated message/workspace state

#### Scenario: Journey suite is blocked until readiness exists
- **WHEN** stable test ids, seeded fixtures, and integration wiring are not yet available
- **THEN** the project defers automated `journey` implementation while keeping the scenario definitions mandatory

### Requirement: The system SHALL keep test scope traceable to behavior scope
Each verification artifact SHALL be traceable to a bounded behavior or journey so downstream agents do not invent broad or redundant coverage.

#### Scenario: Test scope maps back to behavior or journey
- **WHEN** a downstream agent adds a unit, component, integration, or journey test
- **THEN** the test can be mapped back to a defined behavior, requirement, or mandatory flow in the spec set

### Requirement: Verification layers SHALL reflect monorepo boundaries
The project SHALL define required coverage across frontend runtime contracts, generated API contracts, Go units, Go integration tests, frontend integration, and end-to-end journeys so downstream implementation does not test the stack as if it were still a frontend-only app.

#### Scenario: Go service logic is not deferred to browser tests
- **WHEN** filter parsing, write shaping, or provider error normalization is implemented in Go services
- **THEN** those behaviors are covered with Go unit tests rather than only through broad end-to-end coverage

### Requirement: Backend integration coverage SHALL run against the Go router and seeded SQLite
The project SHALL verify backend routes and service wiring through API integration tests that execute against the Go router, seeded SQLite data, and `httptest`-style request flows.

#### Scenario: Requirement endpoint integration uses Go router and seeded persistence
- **WHEN** the backend integration suite verifies requirement list or gantt endpoints
- **THEN** the test exercises Go route handling against seeded SQLite-backed data instead of mocking away persistence entirely

### Requirement: Contract verification SHALL guard OpenAPI and generated frontend artifacts
The project SHALL verify that the backend-owned OpenAPI document remains valid and that generated frontend contracts remain synchronized with the Go API semantics.

#### Scenario: Generated TypeScript artifacts drift from the Go contract
- **WHEN** a backend endpoint shape changes without regenerating or reconciling the frontend contracts
- **THEN** the contract verification layer fails before the drift reaches runtime

### Requirement: Frontend integration coverage SHALL exercise API adapters and orchestration bridges
The project SHALL verify the bridge from frontend orchestration to backend API clients and render-contract application without reintroducing browser-owned business repositories as the primary test harness.

#### Scenario: Approved write bridge is covered through API adapters
- **WHEN** the approved bug creation flow is tested at the integration layer
- **THEN** the project covers orchestrator -> API client -> backend response handling -> workspace patch reduction

### Requirement: Journey coverage SHALL include real local web-to-Go-api flows
Once the monorepo stack is runnable from the repository root, the mandatory end-to-end journeys SHALL execute against the local web app and local Go API with seeded demo data.

#### Scenario: Full-stack journey boots the local monorepo stack with Go backend
- **WHEN** the journey suite runs for greeting, bug query, requirement workspace, revenue follow-up, or approved create-bug flows
- **THEN** it starts from the root monorepo workflow and exercises the real web-to-Go-api path instead of a frontend-only mock runtime or the removed Fastify backend

### Requirement: Synthetic corpus generation SHALL have deterministic verification coverage
The project SHALL verify the synthetic knowledge corpus pipeline for total count, required format coverage, deterministic manifest generation, and ingestable metadata outputs.

#### Scenario: Corpus verification rejects incomplete or drifting output
- **WHEN** the corpus generation workflow runs in CI or local verification
- **THEN** the verification layer fails if the total generated documents drop below the required count, any required format is missing, or the emitted manifest and summary metadata drift from the generated files

### Requirement: Representative PMO read/write closure SHALL be mandatory integration coverage
The project SHALL treat representative PMO read/write closure as mandatory integration coverage rather than optional smoke work. At minimum, the suite SHALL cover one full protocol read/write entity, one approval-gated action entity, and representative read-only protocol entities.

#### Scenario: Requirement, bug, and representative PMO reads are required coverage
- **WHEN** the repository declares integration-ready verification for the PMO workspace
- **THEN** the mandatory integration inventory includes requirement read/write closure, bug approval write closure, and read-only protocol renders for task, milestone, risk, and issue

### Requirement: Write-closure verification SHALL prove backend persistence and visible reread
The project SHALL not treat mutation transport success as sufficient write verification. Mandatory integration coverage for write flows SHALL prove both backend persistence and visible reread or refresh from backend truth.

#### Scenario: Write verification fails without persistence confirmation
- **WHEN** a write-path test only proves that preview or execute returned success
- **THEN** that test does not satisfy the required verification layer unless it also proves SQLite persistence and the post-refresh visible UI state

### Requirement: Advanced protocol interactions SHALL be represented in integration coverage
The project SHALL include integration coverage for representative protocol interactions that materially exercise distinct backend mutation paths and refresh semantics, not only first-render happy paths.

#### Scenario: Distinct requirement interaction families are covered
- **WHEN** the project verifies requirement protocol interactions
- **THEN** the integration inventory includes at least one grid requery interaction, one gantt reschedule interaction, and one kanban status-transition interaction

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
