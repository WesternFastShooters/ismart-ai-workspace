## ADDED Requirements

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
