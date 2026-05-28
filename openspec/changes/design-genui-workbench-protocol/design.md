## Context

The repository already has three strong constraints:

1. the database is now a normalized PMO schema centered on `pmo_project`, `pmo_requirement`, `pmo_task`, `pmo_milestone`, `pmo_bug`, `pmo_revenue_snapshot`, `pmo_document`, and governance tables
2. the frontend workbench only renders approved slice families rather than arbitrary JSX
3. writes are approval-gated and must patch workspaces using canonical backend payloads

The current implementation chain is:

- browser orchestrator infers a topic
- frontend tool registry calls fixed backend endpoints
- backend returns fixed DTOs
- frontend workspace factories map DTOs into system-owned widgets

That is enough for the current handcrafted slices, but not for a GenUI workbench where the user can ask for:

- different columns in a requirement list
- different groupings of the same dataset
- the same entity as a table, gantt, kanban, or chart
- edits through generated views

The system therefore needs a backend protocol that is more dynamic than fixed topic DTOs, but still more controlled than raw GraphQL or arbitrary query execution.

## Goals

- Keep slice families finite and system-owned.
- Allow runtime variation in fields, filters, sort, grouping, and layout role.
- Ground all dynamic field selection in a backend-owned field catalog.
- Expose finite business commands for editable generated views.
- Preserve approval and canonical write semantics.
- Allow a phased migration from fixed endpoints to protocol-driven endpoints.

## Non-Goals

- Let the model emit arbitrary JSX.
- Let the client execute arbitrary SQL, joins, or GraphQL selection trees.
- Replace the current topic endpoints in one step.
- Make every possible PMO report configurable in the first iteration.

## Hard Decisions

### 1. The backend SHALL expose a metadata-driven BFF, not arbitrary entity CRUD for GenUI

The GenUI workbench protocol SHALL sit above raw persistence. It is a backend-for-frontend layer that translates:

- AI-selected entity fields
- approved slice families
- controlled filter and grouping rules

into backend-owned queries against the normalized PMO schema.

The workbench SHALL NOT rely on:

- frontend-owned query builders against SQLite
- arbitrary GraphQL documents authored by the model
- one REST endpoint per possible generated widget

### 2. The model SHALL choose only from backend-owned field definitions

Runtime variation in columns or dimensions SHALL be based on a field catalog.

Example:

- the model may request `owner.display_name` only if the field catalog exposes it
- the model may request `risk_count` only if the backend has registered it as a computed field
- the model may not request arbitrary SQL aliases or join paths

This keeps GenUI dynamic while preserving safety and implementation determinism.

### 3. The protocol SHALL be split into metadata, query, and command surfaces

The protocol is divided into three surfaces.

#### Metadata surface

Used by the orchestrator to discover what is allowed:

- entities
- fields
- slice families
- command types

#### Query surface

Used to fetch dynamic slice data:

- slice family
- entity
- fields
- filters
- sort
- grouping
- pagination

#### Command surface

Used to mutate business data through finite command types:

- update fields
- transition status
- move gantt task
- reorder kanban card
- create entity
- submit change request

### 4. Slice families SHALL stay finite even if UI combinations grow

The backend SHALL support a bounded registry of slice families such as:

- `table`
- `kanban`
- `gantt`
- `chart`
- `metric_cards`
- `detail`
- `form`
- `timeline`

The model may choose among these families and request approved fields, but it SHALL NOT introduce a new rendering family on its own.

### 5. Editable generated views SHALL map to finite business commands rather than infinite bespoke APIs

The set of possible generated UIs is open-ended, but the set of business mutations is not.

Editable generated views SHALL compile down to finite command types such as:

- `update_fields`
- `transition_status`
- `move_schedule`
- `assign_owner`
- `link_entities`
- `create_entity`
- `submit_change_request`

This prevents “infinite UI means infinite APIs”.

### 6. The existing fixed endpoints SHALL coexist during migration

The current endpoints remain valid during migration:

- `/api/requirements`
- `/api/requirements/views/gantt`
- `/api/requirements/views/tree`
- `/api/requirements/views/chart`
- `/api/tasks`
- `/api/milestones`
- `/api/projects/dashboard`
- `/api/bugs`
- `/api/revenue/*`
- `/api/knowledge/search`

The new protocol layer SHALL first be introduced in parallel, then selected current slices can be refit to consume it.

## Protocol Shape

### Metadata endpoints

Recommended first endpoints:

- `GET /api/meta/entities`
- `GET /api/meta/entities/{entity}/fields`
- `GET /api/meta/slice-families`
- `GET /api/meta/commands`

Example entity field definition:

```json
{
  "entity": "requirement",
  "fields": [
    {
      "key": "title",
      "label": "需求名称",
      "valueType": "text",
      "displayable": true,
      "filterable": true,
      "sortable": true,
      "editable": true
    },
    {
      "key": "owner.display_name",
      "label": "负责人",
      "valueType": "user",
      "displayable": true,
      "filterable": true,
      "sortable": true,
      "editable": false
    },
    {
      "key": "risk_count",
      "label": "关联风险数",
      "valueType": "number",
      "displayable": true,
      "filterable": false,
      "sortable": true,
      "editable": false,
      "computed": true
    }
  ]
}
```

### Query endpoint

Recommended first endpoint:

- `POST /api/workbench/query`

Request shape:

```json
{
  "topic": "requirement_pool",
  "sliceFamily": "table",
  "entity": "requirement",
  "view": {
    "fields": [
      "title",
      "priority",
      "status",
      "owner.display_name",
      "project.name",
      "planned_end_date"
    ],
    "filters": [
      { "field": "project.id", "op": "eq", "value": "project_wallet_growth" }
    ],
    "sort": [
      { "field": "priority", "direction": "asc" }
    ],
    "pagination": { "page": 1, "pageSize": 20 }
  }
}
```

Response envelope:

```json
{
  "slice": {
    "sliceFamily": "table",
    "entity": "requirement",
    "columns": [
      { "key": "title", "label": "需求名称", "valueType": "text" },
      { "key": "priority", "label": "优先级", "valueType": "enum" },
      { "key": "status", "label": "状态", "valueType": "enum" }
    ],
    "capabilities": {
      "sortable": true,
      "filterable": true,
      "editable": true
    }
  },
  "rows": [
    {
      "id": "req_1",
      "title": "统一需求池入口",
      "priority": "P0",
      "status": "in_progress"
    }
  ],
  "page": {
    "page": 1,
    "pageSize": 20,
    "total": 120
  }
}
```

Family-specific payloads are still allowed inside the same envelope:

- `table` -> `columns + rows`
- `gantt` -> `columns + items + dependencies + timeRange`
- `kanban` -> `lanes + cards`
- `chart` -> `dimensions + measures + series`

### Command endpoints

Recommended first endpoints:

- `POST /api/workbench/commands/preview`
- `POST /api/workbench/commands/execute`

Example `update_fields` command:

```json
{
  "command": "update_fields",
  "entity": "requirement",
  "changes": [
    {
      "id": "req_1",
      "patch": {
        "status": "done",
        "owner_id": "user_lisi"
      }
    }
  ],
  "source": {
    "topic": "requirement_pool",
    "sliceFamily": "table"
  }
}
```

Example `move_schedule` command for gantt:

```json
{
  "command": "move_schedule",
  "entity": "task",
  "payload": {
    "id": "task_1",
    "planned_start_date": "2026-06-01",
    "planned_end_date": "2026-06-05"
  }
}
```

Example `transition_status` command for kanban:

```json
{
  "command": "transition_status",
  "entity": "requirement",
  "payload": {
    "id": "req_1",
    "from": "in_progress",
    "to": "review"
  }
}
```

Preview responses SHALL indicate:

- validation status
- approval required or not
- affected entities
- canonical patch preview for the active workspace

Execute responses SHALL return:

- canonical persisted entities
- workspace patch payloads
- refreshed anchors when needed

## Mapping To Current Schema

The protocol SHALL be grounded in the current normalized schema.

### Requirement entity

Base table:

- `pmo_requirement`

Common joins:

- `user_account` as owner
- `pmo_project` as owning project

Computed fields:

- `risk_count` from `risk` by `project_id`
- `open_bug_count` from `pmo_bug` by `project_id` or linked requirement when available

### Task entity

Base table:

- `pmo_task`

Common joins:

- `user_account` as assignee
- `pmo_project`
- `project_phase`

Family-specific support:

- `gantt` from schedule fields
- `kanban` only if status lanes are registered for this entity

### Milestone entity

Base table:

- `pmo_milestone`

Common joins:

- `user_account` as owner
- `pmo_project`

### Bug entity

Base table:

- `pmo_bug`

Common joins:

- `user_account` as assignee
- `pmo_project`

### Revenue entity

Base tables:

- `pmo_revenue_snapshot`
- `revenue_project_link`
- `organization`

### Knowledge / document entity

Base tables:

- `pmo_document`
- `document_tag`
- `tag`

## Mapping To Current Frontend Runtime

The design is aligned with the current frontend architecture:

- `orchestrator.ts` already decides topic and slice intent
- `workspace/factories.ts` already renders finite widget families
- `toolRegistry.ts` already centralizes backend reads and writes

The migration path is therefore:

1. keep current widget registry and layout ownership
2. replace fixed backend DTO calls with metadata-driven query calls for selected topics
3. keep render contracts finite, but let data shape become more dynamic inside each family

For example, the current `requirementTable` widget can evolve from:

- fixed `RequirementListItem[]`

to:

- `table slice schema + rows`

without abandoning the slice-family model.

## Why Not GraphQL As The Primary Boundary

GraphQL solves field selection, but this workbench needs more than field selection:

- approved slice families
- editable capability declarations
- computed and permissioned field registry
- approval-aware commands
- canonical workspace patch payloads

GraphQL MAY still be used internally later, but it SHALL NOT be the primary AI workbench protocol boundary in this architecture.

## Implementation Plan

### Phase 1: Metadata foundation

- add entity field registry definitions in Go
- expose `/api/meta/entities`, `/api/meta/entities/{entity}/fields`, `/api/meta/slice-families`, `/api/meta/commands`
- keep definitions handwritten and close to current schema

### Phase 2: Query BFF

- add `POST /api/workbench/query`
- support `requirement` + `table` first
- then `requirement` + `gantt` / `kanban` / `chart`
- add validation so only catalog fields are accepted

### Phase 3: Frontend orchestration integration

- extend orchestrator to request fields from metadata before forming dynamic query specs
- refit one slice family at a time, starting with requirement table
- keep current fixed endpoints as fallback during migration

### Phase 4: Command protocol

- add `preview` and `execute` command endpoints
- start with `update_fields` and `transition_status`
- wire approval state to command preview and execute flow

### Phase 5: Canonical workspace patching

- return canonical `patch_slice` payloads from command execution
- let frontend consume backend patch payloads instead of hand-assembling local UI diffs

## Open Questions

- whether `form` slices should use the same query endpoint or a dedicated schema endpoint
- whether cross-entity aggregate views should declare a virtual entity such as `project_dashboard`
- whether command preview should persist a server-side pending action token or remain client-scoped in the first iteration
