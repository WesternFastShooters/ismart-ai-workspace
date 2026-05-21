## ADDED Requirements

### Requirement: The project SHALL use an npm workspaces monorepo layout
The repository SHALL be organized into `apps/*` and `packages/*` workspaces managed by `npm workspaces`.

#### Scenario: Workspace layout is stable
- **WHEN** the project is initialized for local development
- **THEN** it exposes `apps/web`, `apps/api`, and `packages/shared` as the required first-class workspaces

### Requirement: Each workspace SHALL have a single primary ownership role
The web app SHALL own UmiJS UI behavior, the api app SHALL own Fastify server behavior, and the shared package SHALL own cross-app contracts.

#### Scenario: Shared contracts do not remain web-owned
- **WHEN** both frontend and backend need the same entity or widget contract
- **THEN** that contract is defined in `packages/shared` rather than duplicated in `apps/web` or `apps/api`

### Requirement: Cross-workspace imports SHALL follow one-way dependency boundaries
The monorepo SHALL enforce stable dependency direction: `apps/web` MAY import from `packages/shared`, `apps/api` MAY import from `packages/shared`, and `packages/shared` SHALL NOT import from either app workspace. The web app SHALL NOT import server-only code from `apps/api`.

#### Scenario: Shared stays framework-light and app-agnostic
- **WHEN** a shared DTO, schema contract, or domain type is authored
- **THEN** it remains free of Fastify server internals and Umi browser-only runtime dependencies

### Requirement: The root workspace SHALL provide unified developer workflows
The root package SHALL expose stable scripts for install, dev, build, and test across the monorepo.

#### Scenario: One root command starts the local stack
- **WHEN** a developer starts the demo stack from the repository root
- **THEN** the root workspace provides a documented way to start both web and api development flows
