## MODIFIED Requirements

### Requirement: The backend SHALL run as a Go application
The server-side application SHALL use Go as the API runtime for demo endpoints, and `apps/api` SHALL be implemented as a Go module rather than a Fastify application.

#### Scenario: Local API server starts as Go
- **WHEN** the backend workspace boots in local development
- **THEN** the API application starts through the Go server entrypoint rather than a Node/Fastify runtime

### Requirement: The backend SHALL use explicit SQLite ownership through Go tooling
The business demo data layer SHALL be implemented through SQL migrations, `sqlc`-generated queries, and SQLite accessed from Go. Prisma SHALL no longer be the persistence layer after the migration completes.

#### Scenario: Local database remains zero-ops after the Go rewrite
- **WHEN** a developer starts the project on a clean machine
- **THEN** the backend can create, migrate, and seed the demo database without requiring MongoDB, Postgres, CGO setup, or a separately installed database server

### Requirement: The backend SHALL keep route, service, and repository boundaries explicit
HTTP handlers SHALL own transport concerns only, services SHALL own use-case orchestration, and repositories SHALL own SQLite-backed persistence logic through typed query access. Handlers SHALL NOT execute SQL directly.

#### Scenario: Create bug request stays inside Go module boundaries
- **WHEN** the frontend submits an approved create-bug request
- **THEN** the Go HTTP handler validates and forwards the request to a service, and the service uses a repository implementation to persist the bug

### Requirement: The backend SHALL expose typed APIs for frontend orchestration
The Go backend SHALL preserve the current endpoint semantics for bug, requirement, revenue, project, task, milestone, knowledge, and AI flows so the frontend workbench behavior does not require a product rewrite during the backend migration.

#### Scenario: Existing frontend requirement workspace still receives shaped data
- **WHEN** the frontend requests requirement list, gantt, tree, or chart data from the Go backend
- **THEN** the backend returns deterministic DTOs shaped for the existing slice families and topic-patching logic

### Requirement: The backend SHALL own a DeepSeek-compatible AI façade
The backend SHALL continue to provide `GET /api/ai/status` and `POST /api/ai/chat` through Go-owned infrastructure and SHALL normalize provider failures into stable frontend-safe responses.

#### Scenario: Greeting flow continues through the Go AI façade
- **WHEN** the user sends a simple greeting such as `你好`
- **THEN** the frontend reaches the Go AI endpoint and receives either a provider-backed answer or a deterministic mock-mode answer instead of hanging on a removed Node route

### Requirement: The backend SHALL keep a committed, seeded SQLite demo database
The project SHALL keep a committed SQLite database file under `apps/api/data/` and SHALL provide a deterministic rebuild path from migrations plus seed logic.

#### Scenario: Cloned repository can run with committed demo data
- **WHEN** another developer clones the repository and starts the stack
- **THEN** the Go backend can serve the seeded PMO demo dataset immediately, and the committed database remains part of the repo contract
