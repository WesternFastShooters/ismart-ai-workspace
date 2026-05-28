## 1. Shared Protocol Foundation

- [x] 1.1 Extend `packages/shared/src/protocols.ts` with `QuerySchema`, `MutationDelta`, `SlicePayload`, `CommandPreview`, `MutationResult`, `WorkspacePatch`, catalog models, and protocol-capable `WidgetSchema`
- [x] 1.2 Add shared `BlockAction` contracts and define phase-1 table action payloads
- [x] 1.3 Add delta concurrency and idempotency fields including `targetVersions`, `previewToken`, and `idempotencyKey`
- [x] 1.4 Define canonical `querySchemaId` and `refreshPolicy` semantics in shared types
- [x] 1.5 Keep the shared widget union additive while replacing the requirement frontend read/write path with protocol-first rendering
- [x] 1.6 Add protocol examples for `requirement + data-grid/v1 + update_fields`
- [x] 1.7 Define the legacy-to-protocol field mapping for requirement table so canonical query fields do not leak into widget-specific DTO assumptions

## 2. Frontend Block Runtime

- [x] 2.1 Add `apps/web/src/blocks/types.ts` with block definition, adapter, and delta builder contracts
- [x] 2.2 Add `apps/web/src/blocks/registry.ts` to register pre-defined blocks by `blockType`, `rendererType`, `dataShape`, and entity support
- [x] 2.3 Add first definition for requirement table block with `buildQuerySchema`, payload adapter, and `update_fields` delta builder
- [x] 2.4 Introduce a generic `data-grid/v1` renderer widget that consumes `SlicePayload` instead of fixed `RequirementListItem[]`
- [x] 2.5 Refactor `EditableDataTable`-style editing so widgets emit `BlockAction` events instead of mutating local `items` arrays directly
- [x] 2.6 Update `apps/web/src/workspace/WidgetRenderer.tsx` to render protocol-driven block payloads through generic renderer containers instead of requirement-specific widget DTO wiring
- [x] 2.7 Update `apps/web/src/workspace/factories.ts` to create widgets with protocol metadata and `slicePayload`
- [x] 2.8 Update workspace store patch handling to support `replace_slice` or `requery` refresh policies in addition to generic widget patch operations
- [x] 2.9 Choose and implement one explicit refresh path for phase 1: either extend `WorkspacePatchOperation` or handle `refreshPolicy` outside the generic patch union

## 3. Frontend Agent/API Bridge

- [x] 3.1 Extend `apps/web/src/api/pmoApi.ts` with `getWorkbenchCatalog`, `queryWorkbench`, `previewWorkbenchDelta`, and `executeWorkbenchDelta`
- [x] 3.2 Extend `apps/web/src/agent/toolRegistry.ts` to proxy new workbench API calls
- [x] 3.3 Refactor `apps/web/src/agent/orchestrator.ts` so requirement workbench requests go through block selection + `buildQuerySchema` instead of fixed view branching
- [x] 3.4 Make follow-up asks like “加一列负责人邮箱” rebuild a legal `QuerySchema` against catalog metadata rather than mutate widget internals directly
- [x] 3.5 Wire editable table cell changes into `MutationDelta -> preview -> execute`
- [x] 3.6 Make the client preserve and reuse backend-issued `querySchemaId` for follow-up edits and requery flows
- [x] 3.7 Ensure protocol-driven active slices stop relying on raw user-text reconstruction for write context once `querySchemaId` is available

## 4. Backend HTTP Contract

- [x] 4.1 Extend `apps/api/openapi/openapi.yaml` with `/api/workbench/catalog`, `/api/workbench/query`, `/api/workbench/delta/preview`, `/api/workbench/delta/execute`
- [x] 4.2 Add request/response schemas for catalog, query schema, slice payload, block actions, delta preview, delta execute, refresh policy, and workspace patch
- [x] 4.3 Add new routes in `apps/api/internal/http/router/router.go`
- [x] 4.4 Add new handlers in `apps/api/internal/http/handlers/handlers.go`
- [x] 4.5 Regenerate `packages/shared/generated/*` from OpenAPI and keep alias exports in sync
- [x] 4.6 Update `packages/shared/scripts/generate-api-contracts.mjs` so new workbench schemas are actually exported for frontend use
- [x] 4.7 If phase-1 writes use `X-Demo-Actor-Id`, extend backend CORS allow-headers to include it

## 5. Backend Workbench Core

- [x] 5.1 Add `apps/api/internal/workbench/catalog` for entity, field, relation, metric, renderer, and command catalogs
- [x] 5.2 Add `apps/api/internal/workbench/queryschema` validator with field legality, renderer legality, relation legality, and complexity limits
- [x] 5.3 Add `apps/api/internal/workbench/compiler` to convert `QuerySchema` into internal graph requests
- [x] 5.4 Add `apps/api/internal/workbench/graph` resolvers over the normalized `pmo_*` schema
- [x] 5.5 Add `apps/api/internal/workbench/adapters` to convert graph results into renderer payloads such as `data-grid/v1`
- [x] 5.6 Add `apps/api/internal/workbench/delta` validation and preview logic
- [x] 5.7 Add `apps/api/internal/workbench/commands` to compile deltas into domain commands and `WorkspacePatch`
- [x] 5.8 Add preview token validation, version conflict rejection, and execute idempotency handling
- [x] 5.9 Keep the first slice on an in-process graph planner/executor and do not introduce a public `/graphql` dependency for phase 1

## 6. Backend Repositories and Services

- [x] 6.1 Add read-side repositories in `apps/api/internal/store/sqlite` for requirement graph fields and joins to `user_account` and `pmo_project`
- [x] 6.2 Reuse or extend `apps/api/internal/service/requirements.go` as the command authority for requirement writes
- [x] 6.3 Ensure write-side repositories only accept canonical writable fields, never derived projection fields
- [x] 6.4 Add audit trail and actor plumbing hooks so later login/session work can populate `created_by`, `updated_by`, and `audit_log.actor_id`
- [x] 6.5 Add phase-1 actor resolution middleware or helper with `X-Demo-Actor-Id` fallback and anonymous read-only behavior
- [x] 6.6 Ensure requirement write commands always target canonical writable fields such as `ownerId` and never derived display fields such as owner name or project name

## 7. Database-Constrained Catalog Rollout

- [x] 7.1 Register phase-1 requirement field catalog against `pmo_requirement`, `user_account`, and `pmo_project`
- [x] 7.2 Register phase-1 writable requirement command catalog for `update_fields`
- [x] 7.3 Define which fields are readable, sortable, filterable, groupable, aggregatable, and writable
- [x] 7.4 Define actor/permission enforcement points using `user_account`, `user_role`, `role_permission`, and `project_member`
- [x] 7.5 Define exact field metadata for editor hints, enum options, and renderer compatibility so blocks never guess widget configuration

## 8. Incremental Delivery

- [x] 8.1 Deliver `requirement + data-grid/v1 + update_fields` first
- [x] 8.2 Deliver `requirement + gantt/v1 + move_schedule` second
- [x] 8.3 Deliver `requirement + kanban/v1 + transition_status` third
- [x] 8.4 Delete requirement-specific fixed frontend/backend query logic once the protocol-driven requirement path becomes the only active implementation
- [x] 8.5 After requirement proves out, onboard `task`, `milestone`, `risk`, and `issue`
- [x] 8.5.1 Onboard `task + data-grid/v1` as a read-only protocol slice
- [x] 8.5.2 Onboard `milestone + data-grid/v1` as a read-only protocol slice
- [x] 8.5.3 Onboard `risk + data-grid/v1` as a read-only protocol slice
- [x] 8.5.4 Onboard `issue + data-grid/v1` as a read-only protocol slice

## 9. Verification

- [x] 9.1 Add shared type tests or compile checks for protocol compatibility
- [x] 9.2 Add frontend tests for block selection, payload adaptation, and delta generation
- [x] 9.3 Add backend unit tests for query validation, graph compilation, adapter shaping, delta preview, and execute
- [x] 9.4 Add integration tests for `QuerySchema -> SlicePayload` over requirement table
- [x] 9.5 Add integration tests for `MutationDelta -> preview/execute -> WorkspacePatch`
- [x] 9.6 Verify the requirement protocol path is the only active requirement workbench flow and remove the superseded fixed requirement read path
- [x] 9.7 Add frontend renderer coverage for pre-defined table, gantt, kanban, tree, and chart widgets with representative schema/data injection
- [x] 9.8 Add frontend interaction tests that verify editable protocol widgets send the expected preview/execute/requery requests and parameters
- [x] 9.9 Add frontend schema/data matrix tests for data-grid, tree, gantt, kanban, and chart containers across reordered fields, empty states, nesting depth, and sparse payloads
- [x] 9.10 Add frontend interaction matrix tests that verify protocol preview/execute/requery requests remain correct across reordered visible schemas and different edited field keys
- [x] 9.11 Land an OpenSpec frontend verification matrix with several hundred planned protocol-renderer scenarios and stable scenario IDs
- [x] 9.12 Implement the high-density matrix families from `verification-matrix.md` in parameterized frontend tests until the major scenario families are executable in CI
