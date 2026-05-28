# backend-api-persistence Specification

## Purpose
Define the backend runtime, persistence rules, and API ownership for the demo source-of-truth business data.

## Requirements
### Requirement: The backend SHALL run as a Go application
The server-side application SHALL use Go as the API runtime for demo endpoints, and `apps/api` SHALL be implemented as a Go module rather than a Fastify application.

#### Scenario: Local API server starts as Go
- **WHEN** the backend workspace boots in local development
- **THEN** the API application starts through the Go server entrypoint rather than a browser-owned mock runtime or a Node/Fastify runtime

### Requirement: The backend SHALL use explicit SQLite ownership through Go tooling
The business demo data layer SHALL be implemented through SQL migrations, typed repository access, and SQLite accessed from Go. Prisma SHALL no longer be the persistence layer after the migration completes.

#### Scenario: Local database remains zero-ops after the Go rewrite
- **WHEN** a developer starts the project on a clean machine
- **THEN** the backend can create, migrate, and seed the demo database without requiring MongoDB, Postgres, CGO setup, or a separately installed database server

### Requirement: The backend SHALL own business source-of-truth entities
Users, projects, bugs, requirements, revenue snapshots, and knowledge documents SHALL be stored and queried through the backend persistence layer.

Protocol-driven workbench widgets SHALL be considered resolved only when the backend has successfully executed the canonical query and produced data for the requested container.

#### Scenario: Bug query reads from backend persistence
- **WHEN** the frontend asks for a bug list or creates a bug after approval
- **THEN** the data is read from or written to backend persistence instead of frontend-owned IndexedDB business tables

#### Scenario: Protocol widget query resolution requires backend data success
- **WHEN** the frontend submits a candidate protocol widget query for a requirement or portfolio entity
- **THEN** the backend resolves the query against backend-owned business truth and returns success only when the widget data payload has been produced

### Requirement: The backend SHALL expose typed APIs for frontend orchestration
The Go backend SHALL preserve the current endpoint semantics for bug, requirement, revenue, project, task, milestone, knowledge, and AI flows so the frontend workbench behavior does not require a product rewrite during the backend migration.

For protocol-driven workbench reads, the backend SHALL also expose machine-readable query-resolution outcomes so frontend orchestration can repair candidate widget schemas, retry in a bounded manner, or suppress unresolved widgets without guessing from free-form error strings.

#### Scenario: Existing frontend requirement workspace still receives shaped data
- **WHEN** the frontend requests requirement list, gantt, tree, or chart data
- **THEN** the backend returns deterministic DTOs already shaped for the approved slice families and topic-patching logic

#### Scenario: Protocol query failure returns structured repair data
- **WHEN** a workbench query candidate contains an illegal field, sort, filter, or renderer combination
- **THEN** the backend returns a machine-readable invalid-schema response that identifies the failed parts and the legal repair path needed for retry

### Requirement: The backend SHALL keep route, service, and repository boundaries explicit
HTTP handlers SHALL own transport concerns only, services SHALL own use-case orchestration, and repositories SHALL own SQLite-backed persistence logic through typed query access. Handlers SHALL NOT execute SQL directly.

#### Scenario: Create bug request stays inside Go module boundaries
- **WHEN** the frontend submits an approved create-bug request
- **THEN** the Go HTTP handler validates and forwards the request to a service, and the service uses a repository implementation to persist the bug

### Requirement: The backend SHALL return canonical persisted entities after writes
Mutation endpoints SHALL respond with the canonical persisted records and identifiers produced by the backend so the frontend can patch active workspaces without inventing local ids or re-reading browser-owned state.

#### Scenario: Approved create-bug returns canonical row data
- **WHEN** a create-bug request succeeds
- **THEN** the response includes the persisted bug identifier and the normalized row data needed for the frontend to patch the visible bug slice

### Requirement: The backend SHALL own a DeepSeek-compatible AI facade
The backend SHALL continue to provide `GET /api/ai/status` and `POST /api/ai/chat` through Go-owned infrastructure and SHALL normalize provider failures into stable frontend-safe responses.

#### Scenario: Greeting flow continues through the Go AI facade
- **WHEN** the user sends a simple greeting such as `你好`
- **THEN** the frontend reaches the Go AI endpoint and receives either a provider-backed answer or a deterministic mock-mode answer instead of hanging on a removed Node route

### Requirement: The backend SHALL keep a committed, seeded SQLite demo database
The project SHALL keep a committed SQLite database file under `apps/api/data/` and SHALL provide a deterministic rebuild path from migrations plus seed logic.

#### Scenario: Cloned repository can run with committed demo data
- **WHEN** another developer clones the repository and starts the stack
- **THEN** the Go backend can serve the seeded PMO demo dataset immediately, and the committed database remains part of the repo contract
