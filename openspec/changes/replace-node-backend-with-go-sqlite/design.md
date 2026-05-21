## Context

The repository is already a monorepo with a working full-stack story:

- `apps/web`
  - UmiJS chat/workbench frontend
- `apps/api`
  - Fastify + Prisma + SQLite backend
- `packages/shared`
  - shared protocol and type definitions

That shape is good and SHOULD stay. The problem is narrower: the backend implementation and cross-language contract strategy need to change.

Once Go replaces the backend runtime, the previous assumption that both frontend and backend can import `packages/shared` as TypeScript source is no longer valid. This is the architectural risk most likely to create drift unless the rewrite defines a single contract ownership model up front.

## Goals

- Preserve the current monorepo shape and the one-command developer experience.
- Replace the Node/Fastify/Prisma backend with a Go + SQLite backend.
- Preserve the visible frontend behavior and the existing workbench semantics.
- Keep deterministic seeded PMO demo data committed in the repository.
- Make the cross-language contract ownership explicit so web and api do not drift.
- Define a module graph, critical path, and verification matrix that downstream implementation can follow without inventing structure.

## Non-Goals

- Rebuild the frontend shell or the workbench UI from scratch.
- Introduce microservices, message queues, or distributed workflows.
- Move browser-local workbench editing state to the server.
- Introduce authentication, authorization, or multi-tenant concerns.
- Replace SQLite in this phase.

## Hard Decisions

### 1. The monorepo SHALL remain `apps/web` + `apps/api` + `packages/shared`

The repo structure remains:

```txt
apps/
  web/
  api/
packages/
  shared/
```

`apps/api` SHALL become a Go module, but it SHALL remain a first-class monorepo workspace so the root package can still orchestrate:

- `npm run dev`
- `npm run build`
- `npm run test`

through wrapper scripts.

This avoids a repo split and keeps the “clone and run” story intact.

### 2. The backend SHALL use Go + Chi + SQLite

The backend SHALL use:

- Go for the application runtime
- `chi` for HTTP routing
- standard `net/http` middleware where practical
- SQLite as the persistent demo database

`chi` is chosen because it keeps transport wiring explicit and lightweight, which matches the existing route -> service -> repository architecture.

### 3. Persistence SHALL use explicit SQL ownership rather than Prisma

The backend SHALL replace Prisma with:

- SQL migration files checked into the repo
- `sqlc` generated query code for typed repository access
- `goose` for migrations and seed/bootstrap orchestration
- `modernc.org/sqlite` as the SQLite driver so local bootstrap does not depend on CGO

This combination is chosen to keep the data layer explicit, typed, and clone-friendly.

### 4. Backend-owned HTTP contracts SHALL be defined from OpenAPI

Once the backend is Go, TypeScript source can no longer be the direct runtime-shared contract layer.

The canonical server/client contract SHALL be:

- `apps/api/openapi/openapi.yaml`

From that canonical contract:

- TypeScript API types and clients SHALL be generated into `packages/shared/generated`
- Go handler request/response DTOs MAY be handwritten, but they SHALL conform to the OpenAPI contract and SHALL be validated by contract tests

`packages/shared/src` SHALL remain the home for browser-owned widget schema types, workbench protocol types, and frontend runtime contracts that are not server DTOs.

### 5. The backend SHALL preserve the outward API semantics during the rewrite

The Go rewrite SHALL preserve the existing API surface unless a spec explicitly changes it.

Required endpoints include:

- `GET /health`
- `GET /api/ai/status`
- `POST /api/ai/chat`
- `GET /api/bugs`
- `POST /api/bugs`
- `GET /api/projects/dashboard`
- `GET /api/tasks`
- `GET /api/milestones`
- `GET /api/requirements`
- `GET /api/requirements/views/gantt`
- `GET /api/requirements/views/tree`
- `GET /api/requirements/views/chart`
- `GET /api/revenue/summary`
- `GET /api/revenue/related-projects`
- `GET /api/knowledge/search`

This keeps the frontend migration bounded to transport and generated client changes rather than simultaneous behavior churn.

### 5.1 The migration SHALL use an explicit transitional runtime gate

Until Node backend code is fully removed, the repo MAY keep a temporary `API_RUNTIME` switch that allows maintainers to run either the legacy Node path or the Go path.

During this migration:

- the root and workspace workflows SHALL support `API_RUNTIME=go`
- `API_RUNTIME=go` SHALL become the default path once endpoint parity and local boot are verified
- `API_RUNTIME=node` SHALL exist only as a temporary fallback for parity checks and SHALL be removed during decommission

This hardens the migration boundary and prevents downstream implementation from guessing whether dual runtime support is permanent.

### 6. The Go backend SHALL keep explicit module boundaries

The Go backend SHALL be organized as:

```txt
apps/api/
  cmd/server/
  internal/config/
  internal/http/
    handlers/
    middleware/
    router/
  internal/service/
  internal/repository/
  internal/store/sqlite/
    sqlc/
  internal/llm/
  internal/seed/
  internal/domain/
  migrations/
  openapi/
```

Responsibilities:

- `cmd/server`
  - process bootstrap only
- `internal/config`
  - env parsing and defaults
- `internal/http/handlers`
  - request parsing and response formatting only
- `internal/http/router`
  - route registration only
- `internal/service`
  - orchestration-safe business use cases
- `internal/repository`
  - repository interfaces
- `internal/store/sqlite`
  - SQLite-specific implementations and generated `sqlc` queries
- `internal/llm`
  - DeepSeek-compatible API client and status checks
- `internal/seed`
  - deterministic demo data bootstrap
- `internal/domain`
  - backend business entities and shaping helpers

Handlers SHALL NOT issue SQL directly. Services SHALL NOT depend on `chi`. Repositories SHALL NOT know about HTTP DTOs.

### 7. Seed data SHALL remain committed and reproducible

The project SHALL continue to ship with a seeded SQLite database checked into the repository for immediate demo startup.

The rewrite SHALL define:

- a canonical DB path under `apps/api/data/`
- migrations that can rebuild the schema from empty state
- a deterministic seed command that rehydrates the committed demo dataset
- a Faker-style data generation strategy so large demo datasets are generated rather than manually maintained row by row

The committed database is part of the demo contract and SHALL NOT be ignored.

The seed strategy SHALL use:

- a small set of hand-curated anchor records for named demos such as `钱包科技`, `粤港澳大湾区BG`, and key requirement / bug narratives
- a Faker-style generator for high-volume surrounding data
- a fixed random seed so generated output is stable across rebuilds

For the Go backend, the preferred generator SHALL be a Go-native Faker-equivalent library such as `gofakeit`, rather than hand-authoring every row in source files.

### 9. Knowledge corpus generation SHALL use a renderer pipeline rather than LLM-per-file generation

The project SHALL generate the large demo knowledge corpus without spending AI tokens on one file per document.

The corpus pipeline SHALL use:

- Faker-style structured data generation for document metadata and body inputs
- text templating for Markdown and HTML-like intermediates
- format-specific renderers for Office and binary outputs
- deterministic batching so a fixed seed can regenerate the same corpus

The target corpus SHALL support at least:

- Markdown
- Word-compatible documents
- PowerPoint-compatible slide decks
- Excel workbooks
- images
- PDFs

The corpus generator MAY live outside the Go runtime as a dedicated helper toolchain, for example under `scripts/corpus/`, as long as it is invoked by documented repo workflows and emits deterministic outputs consumed by the backend knowledge dataset.

The preferred pipeline shape is:

1. generate normalized structured records
2. render Markdown and HTML/text derivatives from templates
3. derive Office and PDF outputs from templates or converters
4. register generated file metadata for ingestion into the knowledge search dataset

The pipeline SHALL keep a small curated slice of manually named anchor documents and generate the high-volume remainder automatically.

### 8. The AI façade SHALL move into Go with explicit failure modes

The backend SHALL continue to own:

- `GET /api/ai/status`
- `POST /api/ai/chat`

The Go AI client SHALL:

- read DeepSeek-compatible env config
- expose a deterministic mock mode for local fallback
- enforce timeouts
- return structured transport errors instead of leaking provider-specific failures directly to the frontend

## Module Relationships

The runtime dependency graph SHALL be:

1. `cmd/server` depends on `internal/config`, `internal/http/router`, and concrete repository/service wiring
2. `internal/http/handlers` depend on `internal/service` interfaces
3. `internal/service` depends on repository interfaces and the AI client interface
4. `internal/store/sqlite` implements repository interfaces through `sqlc` queries
5. `packages/shared/generated` is produced from backend-owned OpenAPI and consumed by `apps/web`
6. `packages/shared/src` remains frontend-owned protocol code and SHALL NOT be imported by Go code

## Critical Path

The implementation SHALL proceed in this order:

1. Freeze the Go stack, contract ownership model, and target API parity.
2. Add OpenAPI ownership and frontend contract generation flow.
3. Scaffold the Go module and root wrapper scripts without removing the current frontend.
4. Create SQLite migrations, `sqlc` query packages, and deterministic seed flow.
5. Implement shared infrastructure:
   - config
   - router
   - error mapping
   - repository wiring
   - AI client
6. Implement domain modules in this order:
   - bugs
   - requirements
   - revenue
   - knowledge
   - projects/tasks/milestones
7. Switch frontend API clients to the generated contract path if needed while preserving endpoint semantics.
8. Run Go unit, Go integration, frontend integration, and Playwright journeys against the Go backend.
9. Remove Fastify/Prisma-specific runtime code only after parity is verified.

This sequence prevents the frontend from losing a working backend before the Go service reaches parity.

## Parallelization

After the contract model is frozen, these tracks MAY proceed in parallel:

- Go backend infrastructure scaffold
- OpenAPI-to-TypeScript generation setup
- frontend API client refit to generated contracts

After the SQLite schema is frozen, these feature tracks MAY proceed in parallel:

- bugs + approved write flow
- requirements + view endpoints
- revenue + related-project follow-up
- knowledge + AI/knowledge retrieval path

Playwright rewrite SHOULD begin only after the Go service exposes stable parity endpoints.

## Testing Strategy

### Go unit tests

Required unit coverage:

- filter parsing
- DTO/domain shaping
- approval-safe write request shaping
- AI client error normalization
- repository-independent service logic
- corpus record generation and deterministic seeding helpers

### Go integration tests

Required integration coverage:

- router + handler + service + repository wiring through `httptest`
- seeded SQLite reads for each domain endpoint
- approved bug creation write path
- AI status endpoint behavior in mock and configured modes
- corpus generation registration against seeded knowledge metadata where applicable

### Contract tests

Required contract coverage:

- OpenAPI document validity
- generated TypeScript client drift detection
- handler response conformance for key endpoints

### Frontend integration tests

Required frontend integration coverage:

- orchestrator to API-client bridge still works with generated contracts
- workspace patching still uses canonical write payloads
- API failures still surface controlled UI states without fallback to browser-owned business repositories

### End-to-end journeys

Mandatory Playwright journeys:

- greeting / pure chat response through the Go AI façade
- bug query -> play workbench -> propose create bug -> approve -> list patch update
- requirement pool -> append requirement form -> switch to project dashboard replacement
- revenue summary -> follow-up related projects append
- knowledge question -> chat-only response and knowledge-backed response path
- save temporary AI workbench into `我的工作台` and reopen persisted tab

### Corpus generation verification

Required corpus verification:

- generated corpus count reaches the required floor
- required file-type mix is present
- generated files are reproducible from a fixed seed
- ingestion metadata can point to the generated files without manual patch-up

## Risks and Mitigations

### Contract drift risk

Mitigation:

- backend-owned OpenAPI
- generated TS contracts
- contract conformance tests

### Bootstrap complexity risk

Mitigation:

- keep root `npm run dev`
- use pure-Go SQLite driver
- keep committed seeded DB

### Rewrite churn risk

Mitigation:

- preserve endpoint semantics first
- preserve frontend UX contract
- remove Node backend only after parity verification
