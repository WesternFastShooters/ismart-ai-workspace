## Context

The current codebase is frontend-centric:

- UmiJS shell and chat/workbench UI
- in-browser state stores
- IndexedDB repositories used as the main business data source

That was sufficient for the first demo, but now the product needs a more realistic architecture:

- a real Node.js backend
- a file-backed SQL database
- clean frontend/backend separation
- shared contracts across both sides

This design fixes those decisions so later implementation does not invent ad hoc server structure.

## Goals / Non-Goals

**Goals**

- Convert the project to an `npm workspaces` monorepo.
- Add a Fastify backend in `apps/api`.
- Add Prisma + SQLite persistence for demo business data.
- Move business truth from frontend IndexedDB into the backend database.
- Keep the current chat/workbench experience while changing only the data access architecture beneath it.
- Define which data remains local-only in the browser and which data becomes server-owned.
- Define the critical path for full-stack migration so AI coding does not refactor blindly.

**Non-Goals**

- Introduce auth, RBAC, or cloud deployment.
- Replace the current orchestrator behavior model.
- Move every UI-local state concern to the server.
- Commit to MongoDB or document-database semantics.
- Add production-grade distributed systems concerns.

## Hard Decisions

### 1. The repository SHALL become an `npm workspaces` monorepo

The top-level structure SHALL be:

```txt
apps/
  web/
  api/
packages/
  shared/
```

Rules:

- `apps/web`
  - owns the UmiJS frontend
- `apps/api`
  - owns Fastify server code, Prisma, seed logic, and HTTP routes
- `packages/shared`
  - owns shared domain contracts, DTOs, and schema-safe protocol types used across web and api

No second frontend package or extra service package SHALL be introduced in this migration unless explicitly required later.

### 2. Fastify SHALL be the backend runtime

The backend SHALL use Fastify rather than NestJS or Express.

Reasons:

- smaller abstraction surface for a demo-first BFF
- strong TypeScript ergonomics
- explicit route/schema ownership
- less boilerplate for AI-assisted iteration

The backend structure SHOULD be modular:

- `routes`
- `services`
- `repositories`
- `plugins`
- `prisma`

### 3. Prisma + SQLite SHALL be the first persistence layer

The demo database SHALL be SQLite, accessed through Prisma.

Reasons:

- one-command local startup
- deterministic seed behavior
- no external DB service required
- relational model matches the domain

The design intentionally does **not** choose MongoDB for MVP because the domain has strong joins and parent-child relations:

- users -> projects
- projects -> bugs
- projects -> requirements
- revenue snapshots -> related projects
- requirements -> parent/child hierarchy

### 4. The backend SHALL become the source of truth for business data

The following data SHALL move to backend ownership:

- users
- projects
- bugs
- requirements
- revenue snapshots
- knowledge documents

The frontend SHALL no longer treat IndexedDB as the authoritative source for these entities.

### 5. IndexedDB SHALL be narrowed to client-local concerns only

IndexedDB MAY remain, but only for client-local state such as:

- conversation UI state if needed
- staged render metadata
- personal workbench client copies if not yet server-backed
- transient cache or offline-friendly reads

It SHALL NOT remain the primary write path for bugs, requirements, or revenue demo data.

### 6. Shared contracts SHALL live in `packages/shared`

The shared package SHALL contain:

- domain types
- API request/response DTOs
- widget schema contracts
- orchestrator-facing contract types that must stay consistent across web and api

The frontend SHALL stop owning the canonical domain types by itself.

### 7. Frontend business repositories SHALL be replaced by API clients

Browser repositories that currently read directly from Dexie SHALL be replaced with backend-facing API clients.

The orchestrator in the web app MAY remain browser-executed for this phase, but its tools SHALL call backend APIs instead of in-browser business repositories.

This preserves the interview-friendly “agent in the frontend” story while still making the data architecture realistic.

### 8. The migration SHALL preserve current visible product behavior

The following product behaviors SHALL stay functionally intact:

- chat-first interaction
- staged render / play-to-workbench
- same-topic patching
- approval-gated writes
- temporary AI workbench vs persistent `我的工作台`
- whitelisted schema-driven widgets

The architecture beneath the UI changes; the user-facing experience should remain stable unless a spec explicitly adds a new capability.

## Workspace Topology

### apps/web

Owns:

- Umi routes and shell
- chat pane and workbench UI
- canvas and my-workbench stores
- frontend orchestrator and tool client adapters
- Playwright tests

### apps/api

Owns:

- Fastify bootstrap
- route registration
- request validation schemas
- service layer
- Prisma client
- migrations and seeds
- API tests

### packages/shared

Owns:

- domain entity types
- workspace widget schema contracts
- API DTOs
- reusable enums and identifiers

## Data Ownership

### Server-owned entities

- `User`
- `Project`
- `Bug`
- `Requirement`
- `RevenueSnapshot`
- `KnowledgeDoc`

### Browser-owned local state

- current input draft
- chat stage visibility
- staged render contracts
- selected/configuring widget ids
- personal workbench local editing state unless later moved server-side

## Backend Modules

The backend SHALL be split into:

- `routes`
  - HTTP endpoints only
- `services`
  - orchestration-safe business use cases
- `repositories`
  - Prisma-backed data access
- `schemas`
  - request/response validation
- `seed`
  - deterministic demo dataset generation

Suggested feature modules:

- `bugs`
- `requirements`
- `revenue`
- `knowledge`
- `conversations` if persisted server-side in this phase

## API Surface

The first backend API set SHALL include:

- `GET /api/bugs`
  - query bug slices by prompt-friendly filters such as month range
- `POST /api/bugs`
  - create bug after approved write
- `GET /api/requirements`
  - list requirement pool rows
- `GET /api/requirements/views/gantt`
  - return gantt-ready requirement tasks
- `GET /api/requirements/views/tree`
  - return tree-table-ready hierarchy
- `GET /api/requirements/views/chart`
  - return analytic chart dataset
- `GET /api/revenue/summary`
  - return revenue dashboard data
- `GET /api/revenue/related-projects`
  - return related projects for a selected org
- `GET /api/knowledge/search`
  - return summary + citations for knowledge queries

The API MAY expose prompt-shaped query parameters in MVP, but route outputs SHALL still be typed and deterministic.

## Frontend Integration Strategy

The migration SHALL proceed in this order:

1. move shared types out of `src/shared` into `packages/shared`
2. add backend API with Prisma models and seed data
3. add frontend API client adapters
4. replace current Dexie business repositories with those adapters
5. keep existing stores and UI widgets intact as much as possible
6. remove unused business-seed ownership from the frontend

The UI layer SHOULD avoid a large visual rewrite during this migration.

## Prisma Schema

The first schema SHOULD model at least:

- `User`
- `Project`
- `Bug`
- `Requirement`
- `RevenueSnapshot`
- `KnowledgeDoc`

Important relations:

- `Project.ownerId -> User.id`
- `Bug.projectId -> Project.id`
- `Bug.assigneeId -> User.id`
- `Requirement.projectId -> Project.id`
- `Requirement.ownerId -> User.id`
- `Requirement.parentId -> Requirement.id?`

## Critical Path

1. Freeze workspace package topology.
2. Freeze backend runtime and database choice.
3. Define shared contracts and move them into `packages/shared`.
4. Create Prisma schema, migration, and seed flow.
5. Add Fastify route modules and typed service layer.
6. Replace frontend business repositories with API clients.
7. Re-run UI/orchestrator flows against backend data.
8. Expand verification to include API and full-stack journeys.

## Parallelization

After the shared contracts are frozen:

- backend schema/routes MAY proceed in parallel with
- frontend client adapter preparation

After the API contracts are frozen:

- bug/revenue/knowledge endpoints MAY proceed in parallel with
- requirements endpoints and view-shaping helpers

## Verification Strategy

Required coverage:

- unit
  - Fastify route/service logic
  - Prisma-backed repository behavior
  - shared DTO normalization
- integration
  - frontend orchestrator -> API client -> backend response -> workspace rendering
  - approved bug creation -> backend write -> frontend patch
- Playwright
  - bug query through real backend data
  - requirement pool render and append through backend data
  - revenue summary and related projects through backend data

## Risks / Mitigations

- Risk: moving too much UI-local state to the backend
  - Mitigation: explicitly keep canvas stage and personal workbench edit state local in this phase
- Risk: shared types drift between packages
  - Mitigation: treat `packages/shared` as the only source for cross-app contracts
- Risk: migration breaks demo startup simplicity
  - Mitigation: choose SQLite and workspace scripts that start web + api with local files only

## Open Questions Resolved

- `NestJS vs Fastify`
  - resolved to `Fastify`
- `MongoDB vs SQLite`
  - resolved to `SQLite`
- `single package vs monorepo`
  - resolved to `npm workspaces` monorepo
