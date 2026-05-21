## ADDED Requirements

### Requirement: The backend SHALL run as a Fastify application
The server-side application SHALL use Fastify as the Node.js runtime for demo APIs.

#### Scenario: Local API server starts as Fastify
- **WHEN** the backend workspace boots in local development
- **THEN** the API application starts through a Fastify server rather than a browser-owned mock runtime

### Requirement: The backend SHALL use Prisma with SQLite for persisted demo data
The business demo data layer SHALL be implemented through Prisma models backed by SQLite.

#### Scenario: Local database requires no external service
- **WHEN** a developer starts the project on a clean machine
- **THEN** the backend can create, migrate, and seed the demo database without requiring MongoDB or a separately installed database server

### Requirement: The backend SHALL own business source-of-truth entities
Users, projects, bugs, requirements, revenue snapshots, and knowledge documents SHALL be stored and queried through the backend persistence layer.

#### Scenario: Bug query reads from backend persistence
- **WHEN** the frontend asks for a bug list or creates a bug after approval
- **THEN** the data is read from or written to backend persistence instead of frontend-owned IndexedDB business tables

### Requirement: The backend SHALL expose typed APIs for frontend orchestration
The backend SHALL provide typed HTTP endpoints for bug, requirement, revenue, and knowledge flows that are stable enough for frontend orchestration and workspace rendering.

#### Scenario: Requirement view data is shaped by backend endpoints
- **WHEN** the frontend requests requirement list, gantt, tree, or chart data
- **THEN** the backend returns deterministic DTOs already shaped for the approved slice families

### Requirement: The backend SHALL keep route, service, and repository boundaries explicit
HTTP routes SHALL own transport concerns only, services SHALL own use-case orchestration, and repositories SHALL own Prisma-backed persistence logic. Route handlers SHALL NOT reach into Prisma directly.

#### Scenario: Create bug request stays inside backend module boundaries
- **WHEN** the frontend submits an approved create-bug request
- **THEN** the Fastify route validates and forwards the request to a service, and the service uses a repository to persist the bug through Prisma

### Requirement: The backend SHALL return canonical persisted entities after writes
Mutation endpoints SHALL respond with the canonical persisted records and identifiers produced by the backend so the frontend can patch active workspaces without inventing local ids or re-reading browser-owned state.

#### Scenario: Approved create-bug returns canonical row data
- **WHEN** a create-bug request succeeds
- **THEN** the response includes the persisted bug identifier and the normalized row data needed for the frontend to patch the visible bug slice
