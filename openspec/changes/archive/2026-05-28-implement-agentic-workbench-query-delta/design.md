## Context

Current implementation is still organized around fixed topic DTOs and fixed widget data contracts:

### Frontend today

- `apps/web/src/agent/orchestrator.ts` decides between fixed requirement widgets by keyword.
- `apps/web/src/agent/toolRegistry.ts` calls fixed API methods.
- `apps/web/src/api/pmoApi.ts` fans out one requirement request into `/api/requirements`, `/views/gantt`, `/views/tree`, `/views/chart`.
- `apps/web/src/workspace/factories.ts` builds `WidgetSchema` instances with hard-coded `items`.
- `apps/web/src/workspace/WidgetRenderer.tsx` switches by widget type and passes DTO arrays directly.
- `apps/web/src/widgets/RequirementTableWidget.tsx` is still coupled to `RequirementListItem[]` and a fixed column list.
- `packages/shared/src/protocols.ts` defines widget DTO unions, but has no dynamic query/delta protocol.

### Backend today

- `apps/api/openapi/openapi.yaml` exposes one REST path per topic/view.
- `apps/api/internal/http/router/router.go` registers fixed routes.
- `apps/api/internal/http/handlers/handlers.go` returns fixed payload shapes.
- `apps/api/internal/service/requirements.go` reads one requirement list and manually derives table/gantt/tree/chart shapes.
- `apps/api/internal/store/sqlite/*.go` repositories are topic-specific and DTO-oriented.

### Database today

The normalized PMO schema already exists and is the correct persistence base:

- core identity/governance: `organization`, `department`, `user_account`, `role`, `permission`, `user_role`, `role_permission`
- project core: `portfolio`, `program`, `pmo_project`, `project_phase`, `project_status_history`, `project_member`
- execution: `wbs_node`, `pmo_task`, `task_dependency`, `resource_allocation`, `timesheet`, `pmo_milestone`
- requirement/change/risk: `pmo_requirement`, `requirement_relation`, `change_request`, `change_impact`, `risk`, `issue`, `pmo_bug`
- finance/collab/governance: `budget_plan`, `cost_actual`, `pmo_revenue_snapshot`, `revenue_project_link`, `meeting*`, `weekly_report`, `pmo_document`, `approval_*`, `audit_log`

This means the missing piece is no longer the database. The missing piece is a protocol layer between agent intent, backend reads/writes, and pre-defined UI containers.

## Goals

- Keep blocks pre-defined and frontend-owned.
- Let AI vary data selection by generating `QuerySchema`, not JSX.
- Let editable blocks emit `MutationDelta`, not backend-specific patch payloads.
- Keep HTTP/OpenAPI public contract as the canonical integration boundary.
- Use a graph-shaped execution layer internally so backend can assemble many data shapes without adding one endpoint per widget.
- Constrain dynamic behavior against the current normalized PMO schema, field catalog, and permission model.

## Non-Goals

- No public unrestricted `/graphql` endpoint in this phase.
- No arbitrary AI-generated widget source code.
- No direct `MutationDelta -> SQL`.
- No big-bang rewrite of all existing topic endpoints.
- No auth/login implementation in this change; only protocol hooks that will later consume the logged-in actor.

## Core Architecture

### Read chain

`Agent -> BlockDefinition.buildQuerySchema -> POST /api/workbench/query -> QuerySchema validator -> graph compiler -> graph executor -> renderer adapter -> SlicePayload -> WidgetRenderer -> block renderer`

### Write chain

`Block interaction -> BlockDefinition.buildDelta -> POST /api/workbench/delta/preview -> delta validator -> delta compiler -> command preview -> POST /api/workbench/delta/execute -> domain service -> repository -> DB -> WorkspacePatch`

### Why this shape

If blocks directly talk to backend DTO endpoints:

- every renderer variation forces a new endpoint
- blocks absorb too much persistence knowledge
- “加一列”“改成树形”“改成按负责人聚合”会不断侵入前后端

If AI directly emits GraphQL:

- catalog, permission, and complexity control become much harder
- block-level legality and renderer requirements become unclear

`QuerySchema` and `MutationDelta` keep the AI contract narrow, validate-able, and portable.

## Frontend Design

### 1. Replace widget-specific data ownership with block definitions

Introduce a block-definition layer:

- `apps/web/src/blocks/types.ts`
- `apps/web/src/blocks/registry.ts`
- `apps/web/src/blocks/definitions/*.ts`
- `apps/web/src/blocks/adapters/*.ts`
- `apps/web/src/blocks/deltaBuilders/*.ts`

Each block definition should describe:

- `blockType`
- `rendererType`
- `dataShape`
- `capabilities`
- `supportedEntities`
- `buildQuerySchema(input, context)`
- `adaptSlicePayload(payload)`
- `buildDelta(action, context)`

This is intentionally different from “block class owns hard-coded querySchema”.

The query is runtime-built from:

- user ask
- current topic/entity
- block capability constraints
- backend metadata catalog

### 2. Keep widgets presentational

Widgets under `apps/web/src/widgets/*` should only:

- render a stable renderer payload
- emit structured user actions

They should not:

- know PMO table names
- build backend URLs
- understand GraphQL
- own field legality rules

### 3. Evolve `WidgetSchema`

Current `WidgetSchema` mostly carries `items`.

Because the current codebase uses a discriminated union widget model, protocol rollout SHALL keep the shared widget union additive, but the requirement phase-1 frontend path SHALL cut over to protocol-first rendering instead of preserving the old requirement DTO renderer path.

Phase-1 rule:

- keep existing widget `type` branches such as `requirementTable`
- add protocol metadata onto the migrated widget branch
- let `WidgetRenderer` dispatch protocol payloads through generic renderer containers; the old requirement-specific DTO renderer path is removed once phase-1 is active

Target additive shape:

```ts
type WidgetSchema = {
  id: string
  type: string
  title?: string
  layout?: WidgetLayoutConfig
  protocol?: {
    blockType: string
    rendererType: string
    dataShape: string
    querySchemaId?: string
    slicePayload?: SlicePayload
    capabilities?: Record<string, boolean>
  }
  legacy?: Record<string, unknown>
}
```

This keeps the shared runtime shape stable while allowing the requirement phase-1 implementation to fully replace its old frontend read/write logic.

### 4. First migrated block

First migration should be:

- entity: `requirement`
- block: requirement table
- renderer: `data-grid/v1`
- first editable action: `update_fields`

That is the smallest slice that proves:

- dynamic columns
- backend-validated read schema
- editable cells
- write preview/execute

After the requirement write path proves stable, later entity onboarding may proceed incrementally as read-only `data-grid/v1` slices before introducing per-entity write commands or additional renderer-specific deltas.

### 5. Legacy-to-protocol field migration rule

The requirement topic currently exposes legacy UI DTO field names such as:

- `startDate`
- `endDate`
- `ownerName`
- `projectName`

Phase-1 protocol work SHALL introduce canonical query field keys such as:

- `requirement.plannedStartDate`
- `requirement.plannedEndDate`
- `requirement.owner.displayName`
- `requirement.project.name`

The migrated requirement table block must therefore own an explicit field mapping layer:

- protocol field catalog defines canonical keys
- renderer schema defines which canonical fields are visible/editable
- payload adapter maps graph/query results into renderer rows

This avoids mixing protocol field names directly with legacy DTO property names inside widgets.

### 6. Renderer matrix verification rule

Phase-1 verification SHALL not stop at one representative payload per renderer.

The concrete scenario inventory for this rule is tracked in:

- `openspec/changes/implement-agentic-workbench-query-delta/verification-matrix.md`

Pre-defined data containers such as:

- `data-grid/v1`
- `tree-grid` style widgets
- `gantt/v1`
- `kanban/v1`
- charts such as `line`, `column`, `pie`

SHALL be exercised against multiple legal schema/data combinations, including:

- one-column vs multi-column payloads
- reordered column schemas
- asc/desc-oriented datasets
- empty-state payloads
- multiple records/cards/items
- nested tree depths and multiple roots
- empty kanban lanes and multi-lane distributions
- single-point vs multi-point chart datasets

The purpose is to prove that blocks are truly protocol/container driven rather than accidentally coupled to one “requirement-shaped” sample payload.

Editable renderer verification SHALL also cover multiple legal payload shapes so request generation is validated against:

- different visible-field orders
- different edited column keys
- numeric and text field writes
- schema-preserving refresh paths after preview/execute

## Shared Protocol Design

Add the following to `packages/shared/src/protocols.ts`:

- `FieldDefinition`
- `RendererDefinition`
- `BlockAction`
- `QuerySchema`
- `QueryFilter`
- `QuerySort`
- `QueryGroupBy`
- `QueryMetric`
- `SlicePayload`
- `MutationDelta`
- `CommandPreview`
- `MutationResult`
- `WorkspacePatch`
- `BlockDefinitionDescriptor`
- `WorkbenchCatalogResponse`

### QuerySchema

```ts
type QuerySchema = {
  id?: string
  topic: string
  entity: string
  rendererType: string
  dataShape: string
  mode: 'record' | 'aggregate'
  fields?: Array<{ key: string }>
  filters?: Array<{ field: string; op: string; value: unknown }>
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>
  pagination?: { page: number; pageSize: number }
  groupBy?: Array<{ field: string }>
  metrics?: Array<{ type: 'count' | 'sum' | 'avg' | 'min' | 'max'; field?: string; as: string }>
  relations?: Array<{ key: string; fields: Array<{ key: string }> }>
}
```

Notes:

- `rendererType` and `dataShape` are not an enum of all future UI. They are stable identifiers for pre-defined renderer contracts.
- New renderers are added by registry, not by changing protocol semantics.
- a map renderer can later use `rendererType: "geo-map/v1"` and request fields like `location.longitude`, `location.latitude`, as long as the catalog exposes them.

### BlockAction

Widgets SHALL emit a shared action envelope instead of ad hoc renderer-specific callbacks:

```ts
type BlockAction = {
  actionType: string
  rendererType: string
  dataShape: string
  widgetId: string
  workspaceId?: string
  target: {
    entity: string
    id?: string
    ids?: string[]
    field?: string
  }
  payload: Record<string, unknown>
}
```

Phase-1 table actions:

- `cell_edit_committed`
- `row_selection_changed`
- `request_add_column`
- `request_sort_change`
- `request_filter_change`

This is the contract that `buildDelta(action, context)` consumes.

### SlicePayload

```ts
type SlicePayload = {
  rendererType: string
  dataShape: string
  schema: Record<string, unknown>
  data: Record<string, unknown>
  capabilities: Record<string, boolean>
  meta?: {
    querySchemaId?: string
    entity?: string
    totalCount?: number
  }
}
```

Examples:

- `data-grid/v1`: `schema.columns`, `data.rows`
- `tree-grid/v1`: `schema.columns`, `data.nodes`
- `gantt/v1`: `schema.fields`, `data.items`, `data.dependencies`
- `kanban/v1`: `schema.lanes`, `data.cards`
- `chart/v1`: `schema.series`, `data.points`
- `geo-map/v1`: `schema.layers`, `data.features`

`rows` in `data-grid/v1` means “tabular record rows inside that renderer payload”. It is not a claim that all renderers use rows.

### MutationDelta

```ts
type MutationDelta = {
  requestId?: string
  deltaType: string
  entity: string
  target: { ids: string[] }
  changes: Record<string, unknown>
  concurrency?: {
    targetVersions: Record<string, number>
    policy: 'reject_on_conflict'
  }
  context: {
    topic: string
    rendererType: string
    dataShape: string
    widgetId?: string
    workspaceId?: string
    querySchemaId?: string
  }
}
```

Examples:

- `update_fields`
- `transition_status`
- `move_schedule`
- `reorder_tree`
- `change_lane`
- `bind_location`

The delta protocol is extensible without creating one transport endpoint per renderer.

Preview and execute SHALL use explicit envelopes:

```ts
type MutationPreviewRequest = {
  delta: MutationDelta
}

type MutationPreviewResponse = {
  previewToken: string
  commandPreview: CommandPreview
  affectedVersions: Record<string, number>
  requiresApproval: boolean
  workspacePatchPlan?: WorkspacePatch
}

type MutationExecuteRequest = {
  delta: MutationDelta
  previewToken: string
  idempotencyKey: string
}
```

Rules:

- preview validates the delta against current DB versions
- execute must verify the `previewToken`
- execute must reject if `targetVersions` no longer match
- execute must be idempotent on `idempotencyKey`

## Backend Design

### 1. Public HTTP surface remains REST/OpenAPI

Add workbench endpoints:

- `GET /api/workbench/catalog`
- `POST /api/workbench/query`
- `POST /api/workbench/delta/preview`
- `POST /api/workbench/delta/execute`

Recommended purposes:

- `/catalog`: tells frontend/agent what entities, fields, renderers, filters, metrics, and commands are legal
- `/query`: accepts `QuerySchema`, returns `SlicePayload`
- `/delta/preview`: validates and previews a `MutationDelta`
- `/delta/execute`: executes an approved delta and returns canonical results plus workspace patch

For the requirement phase-1 cutover, the frontend no longer relies on current fixed requirement endpoints. If backend compatibility endpoints remain briefly during rollout, they are not part of the active requirement workbench flow.

The current HTTP stack also requires one implementation detail to be explicit:

- if phase-1 actor resolution uses `X-Demo-Actor-Id`, the CORS allow-header list must be extended to include it
- this is part of backend HTTP contract work, not an implementation afterthought

### 2. Internal graph layer is GraphQL-shaped, but not public

This design intentionally uses GraphQL as an internal read execution model:

- it is good at sparse field selection
- it matches nested relation fetches
- it reduces endpoint explosion

But phase 1 should not expose free-form GraphQL text over HTTP.

Recommended implementation boundary:

- `queryschema` package validates the user/agent contract
- `compiler` package compiles `QuerySchema` into an internal `GraphRequest`
- `graph` package executes that request through backend-owned resolvers
- `adapters` package converts graph data into renderer payloads

Two acceptable implementation strategies:

1. start with an in-process graph plan/resolver engine and no external GraphQL parser
2. use a lightweight Go GraphQL library internally later if introspection or tooling becomes valuable

The contract does not depend on which strategy is chosen first.

Phase-1 implementation rule:

- do not introduce an externally accessible `/graphql` route
- do not block the slice on adopting a third-party GraphQL library
- an in-process graph request planner/executor is acceptable for the first slice as long as it preserves the internal graph boundary described here

### 3. New backend module layout

Recommended new packages:

- `apps/api/internal/workbench/catalog`
- `apps/api/internal/workbench/queryschema`
- `apps/api/internal/workbench/compiler`
- `apps/api/internal/workbench/graph`
- `apps/api/internal/workbench/adapters`
- `apps/api/internal/workbench/delta`
- `apps/api/internal/workbench/commands`

Recommended integration points:

- `handlers.go`: add workbench handlers
- `router.go`: register workbench routes
- `openapi.yaml`: add request/response models
- `service/*`: keep business services authoritative for domain commands
- `store/sqlite/*`: add focused repositories for graph resolvers and command persistence

### 4. Catalogs are the safety boundary

The backend must own these catalogs:

- entity catalog
- field catalog
- relation catalog
- aggregate metric catalog
- renderer capability catalog
- command catalog

The catalog response must be precise enough that frontend blocks and the orchestrator never need to guess.

Minimum field metadata:

- `key`
- `label`
- `valueType`
- `sourcePath`
- `readable`
- `writable`
- `sortable`
- `filterableOps`
- `groupable`
- `aggregatableMetrics`
- `rendererTypes`
- `editor`
- `enumOptions`
- `relationKey`

Minimum renderer metadata:

- `rendererType`
- `dataShape`
- `supportedEntities`
- `requiredFieldSets`
- `optionalFieldSets`
- `supportedActions`
- `capabilities`

Minimum command metadata:

- `deltaType`
- `entity`
- `writableFields`
- `requiredPermissions`
- `requiresPreview`
- `requiresApprovalRule`
- `supportedRendererTypes`

The frontend-generated contract exports also require one repository-specific rule:

- adding schemas to `openapi.yaml` is not sufficient
- `packages/shared/scripts/generate-api-contracts.mjs` must be kept in sync so new workbench schemas are exported through `packages/shared/generated`

The compiler must reject:

- unknown fields
- unknown relations
- unsupported aggregations
- fields not valid for the chosen renderer
- fields not visible to current actor
- filters/sorts not allowed for the entity

## Database Constraint Model

Dynamic query/write does not mean dynamic schema freedom.

The current PMO tables remain the source of truth. The workbench only exposes a curated projection of them.

### Example: requirement field catalog

Phase-1 requirement catalog should start with mappings like:

| Query field key | Source |
| --- | --- |
| `requirement.id` | `pmo_requirement.id` |
| `requirement.title` | `pmo_requirement.title` |
| `requirement.priority` | `pmo_requirement.priority` |
| `requirement.status` | `pmo_requirement.status` |
| `requirement.progress` | `pmo_requirement.progress` |
| `requirement.plannedStartDate` | `pmo_requirement.planned_start_date` |
| `requirement.plannedEndDate` | `pmo_requirement.planned_end_date` |
| `requirement.owner.id` | `pmo_requirement.owner_id` |
| `requirement.owner.displayName` | `user_account.display_name` via `owner_id` |
| `requirement.project.id` | `pmo_requirement.project_id` |
| `requirement.project.name` | `pmo_project.name` via `project_id` |
| `requirement.parentId` | `pmo_requirement.parent_requirement_id` |

Phase-1 writable requirement fields should be narrower:

- `title`
- `priority`
- `status`
- `ownerId`
- `plannedStartDate`
- `plannedEndDate`
- `progress`

Non-writable derived fields such as `owner.displayName` and `project.name` must never be accepted as direct write targets.

Phase-1 renderer adapter rule:

- requirement table renderer rows may still expose display-oriented columns like owner name and project name
- deltas must always compile against canonical writable fields such as `ownerId`, never against derived display columns

### Example: future geo renderer

If a later renderer needs map plotting:

- add a location-capable entity or extension table
- register fields like `site.longitude`, `site.latitude`, `site.name`
- expose a renderer contract like `geo-map/v1`

No protocol redesign is needed. Only:

- schema extension in DB
- catalog registration
- renderer adapter
- block definition

## Permission and Actor Model

The new schema already contains:

- `user_account`
- `role`
- `permission`
- `user_role`
- `role_permission`
- `project_member`

Workbench query/delta endpoints must be designed to consume an actor identity later, even if phase 1 remains demo-auth or anonymous.

This means:

- catalog responses are actor-filtered
- query validation is actor-aware
- delta preview checks command permissions
- execute writes `created_by`, `updated_by`, approval requester, and `audit_log.actor_id`

This keeps the protocol compatible with the future login/user mechanism rather than forcing another redesign.

### Temporary actor contract for phase 1

To avoid implementation-time guessing before real login lands, workbench endpoints SHALL resolve actor identity in this order:

1. authenticated session actor, if middleware already provides one
2. `X-Demo-Actor-Id` request header
3. configured default demo actor id
4. anonymous read-only actor

Phase-1 rules:

- `GET /api/workbench/catalog` and `POST /api/workbench/query` may run as anonymous only if catalog policy allows it
- `POST /api/workbench/delta/preview` and `POST /api/workbench/delta/execute` require a resolved non-anonymous actor
- handler code must translate the resolved actor into `user_account`, `user_role`, `role_permission`, and `project_member` checks
- browser clients that need demo-write behavior must send `X-Demo-Actor-Id`, and backend CORS config must allow that header

## Refresh and Workspace Patch Model

Protocol-driven editing needs canonical refresh semantics in addition to patch instructions.

Execute responses SHALL return:

- `mutationResult`: command execution outcome with persisted versions
- `workspacePatch`: optional immediate UI patch instructions
- `refreshPolicy`: how the client re-establishes truth

Recommended shape:

```ts
type MutationResult = {
  commandId: string
  entity: string
  affectedIds: string[]
  persistedVersions: Record<string, number>
  workspacePatch?: WorkspacePatch
  refreshPolicy:
    | { mode: 'none' }
    | { mode: 'requery'; querySchemaId: string }
    | { mode: 'replace_slice'; slicePayload: SlicePayload }
}
```

Rules:

- writes that fully describe the visible change may return `workspacePatch` plus `mode: 'none'`
- writes that may invalidate sorting, grouping, filtering, or derived fields must return `mode: 'requery'`
- writes that naturally produce a full canonical payload may return `mode: 'replace_slice'`

`querySchemaId` therefore cannot remain a vague optional hint:

- the backend must mint one canonical id for each accepted `QuerySchema`
- `SlicePayload.meta.querySchemaId` must always be present for protocol-driven slices
- editable slices must echo that id back in `MutationDelta.context.querySchemaId`

Because the current frontend only supports a small `WorkspacePatchOperation` union, phase-1 implementation SHALL do one of these explicitly:

1. extend `WorkspacePatchOperation` to support slice replacement/requery instructions
2. or keep `WorkspacePatchOperation` minimal and let `MutationResult.refreshPolicy` drive client-side requery outside the generic patch union

Implementers must not guess between these at coding time; the chosen approach should be made explicit in the first code slice and kept consistent.

## Concrete File-by-File Change Plan

### Shared

- `packages/shared/src/protocols.ts`
  - add workbench protocol types
  - widen `WidgetSchema`
  - keep the shared union additive while allowing requirement active-path replacement
- `packages/shared/generated/*`
  - regenerate frontend-consumable OpenAPI contracts after adding workbench endpoints and schemas
  - update `packages/shared/scripts/generate-api-contracts.mjs` alias exports when new workbench schemas need frontend-friendly names

### Frontend

- `apps/web/src/api/pmoApi.ts`
  - add `getWorkbenchCatalog`
  - add `queryWorkbench`
  - add `previewWorkbenchDelta`
  - add `executeWorkbenchDelta`
- `apps/web/src/agent/toolRegistry.ts`
  - proxy new workbench API methods
- `apps/web/src/agent/orchestrator.ts`
  - replace fixed requirement widget/view branching with block selection + `buildQuerySchema`
- `apps/web/src/workspace/factories.ts`
  - create protocol-capable widget factories
- `apps/web/src/workspace/WidgetRenderer.tsx`
  - dispatch by renderer/block payload, not only legacy `items`
- `apps/web/src/widgets/DataGridWidget.tsx`
  - consume `SlicePayload` for `data-grid/v1`
- `apps/web/src/widgets/RequirementTableWidget.tsx`
  - if still present, it is only a temporary non-protocol compatibility shell and not the active requirement phase-1 path
- `apps/web/src/widgets/EditableDataTable.tsx`
  - stop mutating local item arrays directly
  - emit shared `BlockAction` payloads for edit commits
- `apps/web/src/store/workspaceStore.ts`
  - support canonical `replace_slice` or `requery` refresh handling after execute
- `apps/web/src/blocks/*`
  - add registry, definitions, adapters, delta builders
- `apps/web/src/agent/orchestrator.ts`
  - preserve backend-issued `querySchemaId`
  - avoid rebuilding write context from raw user text once a protocol-driven slice is active

### Backend

- `apps/api/openapi/openapi.yaml`
  - add catalog/query/delta endpoints and schemas
- `apps/api/internal/http/router/router.go`
  - wire new handlers
  - allow `X-Demo-Actor-Id` in CORS headers if demo actor flow is used
- `apps/api/internal/http/handlers/handlers.go`
  - decode/encode workbench requests
- `apps/api/internal/workbench/*`
  - add catalog, compiler, graph, adapter, delta, command modules
- `apps/api/internal/service/requirements.go`
  - reuse as command authority for requirement writes where appropriate
- `apps/api/internal/store/sqlite/*`
  - add repositories for requirement graph reads and command persistence

## Incremental Delivery Plan

### Slice 1

- `requirement + data-grid/v1 + update_fields`
- prove dynamic column selection
- prove editable table write preview/execute

### Slice 2

- `requirement + gantt/v1 + move_schedule`
- add schedule-oriented renderer payload

### Slice 3

- `requirement + kanban/v1 + transition_status`
- add board/lane semantics

### Slice 4

- onboard `task`, `milestone`, `risk`, `issue`, `change_request`

## Testing Strategy

Backend:

- query schema validator tests
- compiler tests
- graph resolver tests
- adapter tests
- delta preview/execute tests
- permission rejection tests

Frontend:

- block registry selection tests
- query schema builder tests
- payload adapter tests
- delta builder tests
- renderer compatibility tests

Integration:

- requirement table query path
- requirement table edit path
- protocol requirement path is the only active requirement workbench flow

## Open Questions Resolved By This Design

### “是不是以后每种 UI 都要一个接口？”

No. The transport interface is stable:

- `catalog`
- `query`
- `delta preview`
- `delta execute`

New UI containers add:

- a renderer contract
- a block definition
- a backend adapter
- catalog entries if new fields/entities are needed

### “这不就很像 GraphQL 了吗？”

Yes, but only as an internal read execution model.

Publicly, the system still exposes controlled REST endpoints carrying `QuerySchema`.

### “数据结构以后变化很大怎么办？”

The protocol is stable because:

- read variability is represented by `QuerySchema`
- write variability is represented by `MutationDelta`
- renderer variability is represented by `rendererType + dataShape`
- persistence variability is contained by schema migrations plus catalog registration
