## MODIFIED Requirements

### Requirement: The backend SHALL own business source-of-truth entities in a normalized PMO schema
The Go backend SHALL store business demo data in a normalized relational PMO schema rather than a flat demo-only table set. The schema SHALL cover project master data, planning, governance, finance, collaboration, and audit entities needed for follow-up product work.

#### Scenario: PMO schema is rebuilt without changing the backend runtime
- **WHEN** the database is rebuilt from migrations on a clean machine
- **THEN** the resulting SQLite schema contains normalized PMO entities rather than the prior 8-table demo skeleton

### Requirement: The backend SHALL keep auth-ready user ownership in the database layer
The database SHALL include login-ready user ownership tables, including user identity, roles, and permissions, even if authentication APIs are implemented in a later phase.

#### Scenario: Database is prepared for later login implementation
- **WHEN** the migration completes
- **THEN** the schema includes user credentials and role-mapping tables needed for a later login and permission implementation

### Requirement: The backend SHALL preserve current API-facing read semantics during the database-first phase
The database refactor SHALL preserve the current repository read semantics needed by the existing API layer during this phase, even though the physical schema has changed.

#### Scenario: Existing requirement and portfolio reads still work
- **WHEN** the current Go repositories query users, projects, requirements, tasks, milestones, revenue snapshots, or knowledge documents
- **THEN** they can still resolve the expected read shape while the physical schema is already normalized
