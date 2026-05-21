# Proposal: Replace the Node Backend with a Go + SQLite API While Preserving the Monorepo UX

The current repository already proved the product shape we want:

- UmiJS frontend in `apps/web`
- chat-first PMO workspace interaction
- backend-owned business demo data
- one-command root development workflow

But the backend runtime is still a Node/Fastify + Prisma application. The next iteration SHALL replace that backend implementation with Go while preserving the existing product contract and the interview-friendly monorepo story.

The new backend direction SHALL be:

- `apps/web`
  - UmiJS frontend
- `apps/api`
  - Go HTTP API
- `packages/shared`
  - frontend-owned widget and orchestration protocol types
  - generated TypeScript API contracts derived from backend-owned OpenAPI

The backend rewrite SHALL keep SQLite as the demo database and SHALL preserve seeded PMO data for:

- users
- projects
- requirements
- bugs
- tasks
- milestones
- revenue snapshots
- knowledge documents

The backend rewrite SHALL also preserve the existing API responsibilities:

- domain query and mutation endpoints
- AI proxy / orchestration façade endpoints for DeepSeek-compatible chat completion calls
- deterministic local seed data for interview/demo startup
- non-AI bulk corpus generation for knowledge-demo source documents

## Why

- Go makes the backend story stronger for interviews that value service boundaries, concurrency, and typed APIs outside the JavaScript runtime.
- A Go backend reduces the feeling that the project is “frontend plus a thin Node wrapper”.
- SQLite still gives zero-ops local startup, deterministic fixtures, and a committed demo database that others can clone and run immediately.
- The rewrite is an architecture migration, not a product pivot: the UI behavior, workbench semantics, and schema-driven slices should remain stable.

## What Changes

- Replace Fastify/Prisma backend implementation inside `apps/api` with a Go service.
- Keep the monorepo root and `npm run dev` workflow, but wrap Go commands from the root scripts.
- Replace TypeScript runtime-shared DTO ownership with backend-owned OpenAPI plus generated frontend contracts.
- Preserve SQLite as the source of truth and keep deterministic seed data in-repo.
- Replace large hand-maintained mock datasets with Faker-style seeded generation while keeping deterministic anchor records for key demos.
- Add a scriptable bulk document corpus generator that can produce at least 1000 mixed-format source documents without consuming LLM tokens one file at a time.
- Preserve the visible frontend behavior and existing API semantics wherever possible so the rewrite does not become a UI rewrite.

## Scope

This change affects:

- backend runtime and package structure
- contract ownership between frontend and backend
- local dev/bootstrap workflow
- persistence and seed flow
- API testing and end-to-end verification

This change does not yet require:

- auth and RBAC
- deployment pipelines
- cloud databases
- replacing the frontend orchestrator with a backend agent
- changing the visible chat/workbench interaction model

## New / Updated Capabilities

- `monorepo-workspace-topology`
  - the monorepo SHALL remain stable while `apps/api` changes from a Node runtime to a Go runtime
- `backend-api-persistence`
  - the backend SHALL run as a Go service with SQLite-backed persistence and DeepSeek-compatible AI endpoints
- `frontend-backend-data-integration`
  - the frontend SHALL consume generated API contracts and stable HTTP semantics during the backend rewrite
- `verification-readiness`
  - the project SHALL define Go unit, Go integration, contract, and full-stack journey coverage
