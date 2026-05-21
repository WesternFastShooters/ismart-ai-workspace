# monorepo-workspace-topology Specification

## Purpose
Define the required repository layout, workspace ownership, and dependency direction for the ismart AI workspace monorepo.

## Requirements
### Requirement: The project SHALL use an npm workspaces monorepo layout
The repository SHALL be organized into `apps/*` and `packages/*` workspaces managed by `npm workspaces`.

#### Scenario: Workspace layout is stable
- **WHEN** the project is initialized for local development
- **THEN** it exposes `apps/web`, `apps/api`, and `packages/shared` as the required first-class workspaces

### Requirement: Each workspace SHALL have a single primary ownership role
The web app SHALL own UmiJS UI behavior, the api app SHALL own Go server behavior, and the shared package SHALL own either frontend runtime protocols or generated cross-language contract artifacts.

#### Scenario: The API workspace changes runtime without breaking repo shape
- **WHEN** the backend is rewritten from Node/Fastify to Go
- **THEN** `apps/api` remains the backend workspace and the repository does not split into a separate backend repo

### Requirement: Cross-workspace imports SHALL follow one-way dependency boundaries
The monorepo SHALL enforce stable dependency direction: `apps/web` MAY import browser-owned protocol types from `packages/shared/src` and generated API contracts from `packages/shared/generated`, while `apps/api` SHALL NOT import TypeScript source from `packages/shared`. Cross-language server/client DTO sharing SHALL happen through backend-owned OpenAPI generation rather than direct source imports.

#### Scenario: Go backend does not import TypeScript contracts directly
- **WHEN** the backend and frontend need the same HTTP DTO semantics
- **THEN** the backend owns the OpenAPI contract and the frontend consumes generated TypeScript artifacts instead of both sides importing the same TypeScript source file

### Requirement: The root workspace SHALL provide unified developer workflows
The root package SHALL continue to expose stable scripts for install, dev, build, and test across the monorepo, even though the backend runtime is Go rather than Node.

#### Scenario: Root dev still starts web and Go api together
- **WHEN** a developer starts the demo stack from the repository root
- **THEN** the root workspace provides a documented way to start both web and api development flows without requiring a separate manual backend boot step
