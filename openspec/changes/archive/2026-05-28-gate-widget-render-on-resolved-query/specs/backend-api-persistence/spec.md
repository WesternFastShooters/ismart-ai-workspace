## MODIFIED Requirements

### Requirement: The backend SHALL expose typed APIs for frontend orchestration
The Go backend SHALL preserve the current endpoint semantics for bug, requirement, revenue, project, task, milestone, knowledge, and AI flows so the frontend workbench behavior does not require a product rewrite during the backend migration.

For protocol-driven workbench reads, the backend SHALL also expose machine-readable query-resolution outcomes so frontend orchestration can repair candidate widget schemas, retry in a bounded manner, or suppress unresolved widgets without guessing from free-form error strings.

#### Scenario: Existing frontend requirement workspace still receives shaped data
- **WHEN** the frontend requests requirement list, gantt, tree, or chart data
- **THEN** the backend returns deterministic DTOs already shaped for the approved slice families and topic-patching logic

#### Scenario: Protocol query failure returns structured repair data
- **WHEN** a workbench query candidate contains an illegal field, sort, filter, or renderer combination
- **THEN** the backend returns a machine-readable invalid-schema response that identifies the failed parts and the legal repair path needed for retry

### Requirement: The backend SHALL own business source-of-truth entities
Users, projects, bugs, requirements, revenue snapshots, and knowledge documents SHALL be stored and queried through the backend persistence layer.

Protocol-driven workbench widgets SHALL be considered resolved only when the backend has successfully executed the canonical query and produced data for the requested container.

#### Scenario: Bug query reads from backend persistence
- **WHEN** the frontend asks for a bug list or creates a bug after approval
- **THEN** the data is read from or written to backend persistence instead of frontend-owned IndexedDB business tables

#### Scenario: Protocol widget query resolution requires backend data success
- **WHEN** the frontend submits a candidate protocol widget query for a requirement or portfolio entity
- **THEN** the backend resolves the query against backend-owned business truth and returns success only when the widget data payload has been produced
