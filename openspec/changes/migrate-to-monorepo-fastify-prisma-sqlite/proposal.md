# Proposal: Migrate the Demo to a Monorepo with Fastify, Prisma, and SQLite

The current demo proves the chat-first workspace interaction model, but its business data still lives primarily in the frontend through IndexedDB and in-browser repositories. That makes the product story weaker than it needs to be for a realistic enterprise demo.

The next iteration SHALL move the project to a real full-stack monorepo:

- `apps/web`
  - UmiJS frontend
- `apps/api`
  - Node.js backend using Fastify
- `packages/shared`
  - shared domain types, schema contracts, and API-facing data contracts

The backend SHALL become the source of truth for simulated PMO data:

- users
- projects
- bugs
- requirements
- revenue snapshots
- knowledge documents
- conversation-scoped AI workspace records where needed for demo persistence

The frontend SHALL stop treating IndexedDB as the primary business database. IndexedDB MAY remain only for UI-local state and cache-like concerns.

The chosen backend stack is:

- package/workspace management: `npm workspaces`
- API runtime: `Fastify`
- ORM and migrations: `Prisma`
- demo database: `SQLite`

## Why

- A monorepo gives the project a more credible full-stack shape for interviews and downstream AI coding.
- Fastify gives a lighter, faster Node.js backend than a heavier framework while still supporting strong TypeScript and schema-based API design.
- Prisma + SQLite gives deterministic local setup, typed data access, migration files, and an easy path to PostgreSQL later.
- MongoDB is not preferred for this demo because the current domain is strongly relational and benefits from SQL-style modeling.

## What Changes

- Convert the repo from a single frontend package into an `npm workspaces` monorepo.
- Add `apps/api` as a Fastify backend with modular business routes and a BFF-style API surface for the web app.
- Add Prisma schema, migration, and seed flow backed by SQLite.
- Move mock PMO data out of frontend IndexedDB seed/repository ownership into backend database seed ownership.
- Replace direct frontend business repositories with HTTP client calls to the backend API.
- Move shared domain contracts into `packages/shared`.
- Keep chat/workbench UI behavior, approval flow, and schema-driven rendering, but source the data from the backend.

## Scope

This change affects:

- repo topology and package boundaries
- backend application runtime
- persistence strategy
- frontend data access
- shared contract ownership
- verification strategy for full-stack local development

This change does not yet require:

- cloud deployment
- multi-user auth
- production hardening
- PostgreSQL migration
- real external integrations

## New / Updated Capabilities

- `monorepo-workspace-topology`: The project SHALL use a stable `apps/*` + `packages/*` workspace layout.
- `backend-api-persistence`: The project SHALL provide Fastify APIs backed by Prisma and SQLite as the demo source of truth.
- `frontend-backend-data-integration`: The web app SHALL consume backend APIs instead of reading primary business data from IndexedDB repositories.
- `agent-workspace-orchestration`: The orchestration flow SHALL work through backend-facing tool/repository adapters instead of browser-owned business persistence.
- `verification-readiness`: The verification plan SHALL include backend unit tests, API integration tests, and end-to-end web-to-api journeys.
