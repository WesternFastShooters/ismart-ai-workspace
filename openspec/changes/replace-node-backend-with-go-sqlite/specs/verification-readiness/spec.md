## MODIFIED Requirements

### Requirement: Verification layers SHALL reflect the Go backend boundary
The project SHALL define required coverage across frontend runtime contracts, generated API contracts, Go units, Go integration tests, frontend integration, and end-to-end journeys so downstream implementation does not test the stack as if it were still a Node backend.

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

### Requirement: Journey coverage SHALL include real local web-to-Go-api flows
Once the monorepo stack is runnable from the repository root, the mandatory end-to-end journeys SHALL execute against the local web app and local Go API with seeded demo data.

#### Scenario: Full-stack journey boots the local monorepo stack with Go backend
- **WHEN** the journey suite runs for greeting, bug query, requirement workspace, revenue follow-up, or approved create-bug flows
- **THEN** it starts from the root monorepo workflow and exercises the real web-to-Go-api path instead of a frontend-only mock runtime or the removed Fastify backend
