## ADDED Requirements

### Requirement: Business-domain tool execution SHALL go through backend-facing adapters
The browser-side orchestrator MAY remain in the web app for MVP, but every business-domain read or write tool for bugs, requirements, revenue, and knowledge SHALL execute through typed backend API adapters rather than directly querying browser-owned business repositories.

#### Scenario: Query orchestration uses backend adapters
- **WHEN** the user asks to display the requirement pool or a revenue summary
- **THEN** the orchestrator resolves the intent and obtains business data through backend API clients instead of Dexie-backed business repositories

#### Scenario: Approved write orchestration uses backend adapters
- **WHEN** the user approves a pending create-bug action
- **THEN** the orchestrator executes the mutation through a backend API adapter and consumes the API response as the source for the resulting workspace patch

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
