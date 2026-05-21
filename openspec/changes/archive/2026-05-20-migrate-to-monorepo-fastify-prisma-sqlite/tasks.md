## 1. Archive and Re-baseline

- [ ] 1.1 Confirm the prior `introduce-persistent-my-workbench` change is archived and its spec deltas are applied to main specs
- [ ] 1.2 Freeze the selected stack: `npm workspaces + Fastify + Prisma + SQLite`
- [ ] 1.3 Freeze the rule that backend APIs become the source of truth for business demo data

## 2. Monorepo Topology

- [ ] 2.1 Restructure the repository into `apps/web`, `apps/api`, and `packages/shared`
- [ ] 2.2 Move the current Umi frontend into `apps/web`
- [ ] 2.3 Add root workspace scripts for install, dev, build, test, and lint across all packages
- [ ] 2.4 Define stable package names and import aliases for cross-workspace usage
- [ ] 2.5 Enforce one-way dependency boundaries so `apps/web` and `apps/api` share contracts only through `packages/shared`

## 3. Shared Contracts

- [ ] 3.1 Move shared domain types and workspace schema contracts into `packages/shared`
- [ ] 3.2 Split frontend-only UI state types from backend-shared business types
- [ ] 3.3 Add shared DTOs for bug, requirement, revenue, and knowledge API responses
- [ ] 3.4 Update frontend imports to consume shared contracts from `packages/shared`

## 4. Backend Bootstrap

- [ ] 4.1 Create `apps/api` with Fastify, TypeScript config, and dev/build/test scripts
- [ ] 4.2 Add Fastify plugins for config, CORS, health check, and typed route registration
- [ ] 4.3 Create feature route modules for `bugs`, `requirements`, `revenue`, and `knowledge`
- [ ] 4.4 Define backend service and repository boundaries so routes do not access Prisma directly

## 5. Prisma and SQLite

- [ ] 5.1 Add Prisma to `apps/api` and initialize a SQLite datasource
- [ ] 5.2 Model `User`, `Project`, `Bug`, `Requirement`, `RevenueSnapshot`, and `KnowledgeDoc`
- [ ] 5.3 Add initial migration files and deterministic seed scripts
- [ ] 5.4 Ensure the API app can bootstrap the demo database from seed data with one local command

## 6. API Surface

- [ ] 6.1 Implement `GET /api/bugs` and `POST /api/bugs`
- [ ] 6.2 Implement `GET /api/requirements`
- [ ] 6.3 Implement requirement view-shaping endpoints for gantt, tree, and chart data
- [ ] 6.4 Implement `GET /api/revenue/summary` and `GET /api/revenue/related-projects`
- [ ] 6.5 Implement `GET /api/knowledge/search`
- [ ] 6.6 Freeze error and response shapes for frontend orchestration consumers
- [ ] 6.7 Keep backend route -> service -> repository boundaries explicit and return canonical persisted entities after writes

## 7. Frontend Data Migration

- [ ] 7.1 Replace frontend business repositories that read from IndexedDB with HTTP client adapters
- [ ] 7.2 Keep IndexedDB only for allowed client-local concerns such as staged UI state and personal workbench local persistence
- [ ] 7.3 Update the web orchestrator tool registry to call backend APIs
- [ ] 7.4 Rewire bug, requirement, revenue, and knowledge flows to use backend responses without changing the visible interaction model
- [ ] 7.5 Remove silent fallback paths that could resurrect browser-owned business repositories on API failure

## 8. Requirements Workspace Completeness

- [ ] 8.1 Ensure requirement list, gantt, kanban, tree table, and analytic chart slices work against backend-sourced data
- [ ] 8.2 Ensure same-topic append flows can add requirement slices without full replacement
- [ ] 8.3 Ensure the prompt panel examples cover the new requirement workspace capabilities

## 9. Verification

- [ ] 9.1 Add backend unit tests for repositories and service shaping logic
- [ ] 9.2 Add backend integration tests for Fastify routes with seeded SQLite data
- [ ] 9.3 Update frontend unit/integration tests to mock or exercise API clients instead of browser-owned business repositories
- [ ] 9.4 Add or update Playwright journeys for bug query, requirement pool, revenue follow-up, and approved bug creation using the real local backend
- [ ] 9.5 Validate monorepo startup with one documented local workflow for web + api + database seed
- [ ] 9.6 Verify root-level journey runs exercise the real web-to-api path instead of a frontend-only mock runtime
