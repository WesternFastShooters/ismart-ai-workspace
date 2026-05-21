## ADDED Requirements

### Requirement: Verification layers SHALL reflect monorepo boundaries
The project SHALL define required coverage across shared-contract logic, backend units, frontend component behavior, backend integration, frontend integration, and end-to-end journeys so downstream implementation does not test the stack as if it were still a frontend-only app.

#### Scenario: Shared contract shaping is tested at the lowest reasonable layer
- **WHEN** DTO normalization, filter parsing, or slice-shaping helpers are implemented in `packages/shared` or backend services
- **THEN** those behaviors are covered with logic-unit tests rather than deferred to broad end-to-end coverage

### Requirement: Backend integration coverage SHALL run against Fastify and seeded SQLite
The project SHALL verify backend routes and service wiring through API integration tests that execute against the Fastify app and a deterministic Prisma + SQLite test database or seeded local fixture database.

#### Scenario: Requirement endpoint integration uses seeded persistence
- **WHEN** the backend integration suite verifies requirement list or gantt endpoints
- **THEN** the test exercises Fastify route handling against seeded SQLite-backed data instead of mocking away persistence entirely

### Requirement: Frontend integration coverage SHALL exercise API adapters and orchestration bridges
The project SHALL verify the bridge from frontend orchestration to backend API clients and render-contract application without reintroducing browser-owned business repositories as the primary test harness.

#### Scenario: Approved write bridge is covered through API adapters
- **WHEN** the approved bug creation flow is tested at the integration layer
- **THEN** the project covers orchestrator -> API client -> backend response handling -> workspace patch reduction

### Requirement: Journey coverage SHALL include real local web-to-api flows
Once the monorepo stack is runnable from the repository root, the mandatory end-to-end journeys SHALL execute against the local web app and local Fastify API with seeded demo data.

#### Scenario: Full-stack journey boots the local monorepo stack
- **WHEN** the journey suite runs for bug query, requirement workspace, revenue follow-up, or approved create-bug flows
- **THEN** it starts from the root monorepo workflow and exercises the real web-to-api path instead of a frontend-only mock runtime
