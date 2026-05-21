## 1. Archive and Re-baseline

- [x] 1.1 Confirm the prior `migrate-to-monorepo-fastify-prisma-sqlite` change is merged into main specs and archived
- [x] 1.2 Freeze the selected backend stack: `Go + chi + sqlc + goose + modernc SQLite`
- [x] 1.3 Freeze the rule that the visible frontend interaction model does not change during the backend rewrite

## 2. Contract Ownership

- [x] 2.1 Create backend-owned OpenAPI definitions for the existing API surface under `apps/api/openapi/`
- [x] 2.2 Define generation flow for TypeScript clients and DTOs into `packages/shared/generated`
- [x] 2.3 Split `packages/shared` into frontend-owned protocol/runtime contracts vs generated server-contract artifacts
- [x] 2.4 Add contract validation checks so generated TS artifacts cannot silently drift from the Go backend

## 3. Go Backend Scaffold

- [x] 3.1 Replace the Node runtime in `apps/api` with a Go module while keeping `apps/api` as a root-orchestrated workspace target
- [x] 3.2 Add root wrapper scripts so `npm run dev`, `npm run build`, and `npm run test` still operate the full stack
- [x] 3.3 Scaffold `cmd/server`, `internal/config`, `internal/http`, `internal/service`, `internal/repository`, `internal/store/sqlite`, `internal/llm`, and `internal/seed`
- [x] 3.4 Add structured error mapping, CORS, health check, and request logging middleware
- [x] 3.5 Flip the default root API runtime to Go while keeping `API_RUNTIME=node` as an explicit temporary fallback during parity checks

## 4. SQLite, Migrations, and Seed

- [x] 4.1 Create SQL migrations for users, projects, requirements, bugs, tasks, milestones, revenue snapshots, and knowledge documents
- [x] 4.2 Add `sqlc` query packages and repository implementations for each domain
- [x] 4.3 Define a canonical committed database path under `apps/api/data/`
- [x] 4.4 Implement deterministic seed generation that rebuilds the committed PMO demo dataset
- [x] 4.5 Use a Faker-style Go generator such as `gofakeit` for bulk mock records while preserving curated anchor records for key demo narratives
- [x] 4.6 Add a non-LLM corpus generation script that can batch-produce at least 1000 mixed-format knowledge source documents
- [x] 4.7 Ensure the corpus generator uses templates/renderers plus structured fake data rather than one-tokenized AI generation per file
- [x] 4.8 Place the corpus generator in a dedicated helper toolchain path such as `scripts/corpus/` so Office/PDF render dependencies do not bloat the Go API runtime
- [x] 4.9 Ensure clone-and-run bootstrap works without external database services or CGO prerequisites

## 5. Domain API Parity

- [x] 5.1 Implement `GET /health`
- [x] 5.2 Implement `GET /api/ai/status` and `POST /api/ai/chat`
- [x] 5.3 Implement `GET /api/bugs` and `POST /api/bugs`
- [x] 5.4 Implement `GET /api/projects/dashboard`
- [x] 5.5 Implement `GET /api/tasks`
- [x] 5.6 Implement `GET /api/milestones`
- [x] 5.7 Implement `GET /api/requirements`, `GET /api/requirements/views/gantt`, `GET /api/requirements/views/tree`, and `GET /api/requirements/views/chart`
- [x] 5.8 Implement `GET /api/revenue/summary` and `GET /api/revenue/related-projects`
- [x] 5.9 Implement `GET /api/knowledge/search`
- [x] 5.10 Preserve canonical write payloads so approved workbench mutations patch from persisted backend entities

## 6. Frontend Integration Refit

- [x] 6.1 Refit frontend API clients to consume generated contracts or validated DTOs from the Go API
- [x] 6.2 Preserve existing orchestrator tool interfaces so workbench logic does not need a product-behavior rewrite
- [x] 6.3 Remove Fastify/Prisma-specific assumptions from frontend error handling and status checks
- [x] 6.4 Verify browser-local state responsibilities remain limited to staged UI state and `我的工作台` persistence

## 7. Verification

- [x] 7.1 Add Go unit tests for service logic, filter parsing, DTO shaping, and AI error normalization
- [x] 7.2 Add Go integration tests for router-to-repository paths against seeded SQLite data
- [x] 7.3 Add contract checks for OpenAPI validity and generated TypeScript client drift
- [x] 7.4 Update frontend integration tests to run against the Go-backed API client layer
- [x] 7.5 Rewrite Playwright journeys that depend on backend responses so they execute against the Go service
- [x] 7.6 Add verification for corpus file count, format coverage, deterministic rebuild, and ingestable metadata output
- [x] 7.7 Verify root `npm run dev`, `npm run build`, and `npm run test` operate the full web + Go API stack

## 8. Decommission Node Backend

- [x] 8.1 Remove Fastify runtime files after the Go service reaches endpoint parity
- [x] 8.2 Remove Prisma schema, migration, and seed tooling after SQLite migration parity is verified
- [x] 8.3 Update README and local bootstrap docs to describe the Go backend workflow
