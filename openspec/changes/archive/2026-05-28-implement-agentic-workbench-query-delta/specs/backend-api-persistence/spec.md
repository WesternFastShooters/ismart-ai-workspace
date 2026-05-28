## MODIFIED Requirements

### Requirement: The backend SHALL support protocol-driven workbench reads over the normalized PMO schema
The backend SHALL support protocol-driven workbench reads by validating a `QuerySchema`, compiling it into a constrained internal graph query, executing against the normalized PMO schema, and adapting the result into a renderer-specific payload.

#### Scenario: Requirement table is served from protocol-driven query execution
- **WHEN** the frontend submits a legal requirement `QuerySchema` targeting a pre-defined data-grid renderer
- **THEN** the backend validates the schema against catalog constraints, executes the corresponding graph query over PMO tables, and returns a renderer-specific payload instead of a fixed topic DTO

### Requirement: The backend SHALL support protocol-driven workbench writes through delta compilation
The backend SHALL accept editable workbench interactions as `MutationDelta`, validate them against writable field and command constraints, compile them into domain commands, and persist them through backend-owned service logic.

#### Scenario: Table edit becomes domain command instead of direct field patch
- **WHEN** a user edits a legal field in a protocol-driven requirement table
- **THEN** the frontend submits `MutationDelta`, and the backend validates, previews approval if needed, executes the resulting command, and returns canonical patch data

### Requirement: The backend SHALL constrain graph querying through catalogs rather than arbitrary graph freedom
The graph execution layer SHALL remain internal and constrained by backend-owned entity, field, relation, aggregate, and command catalogs.

#### Scenario: Illegal field or relation is rejected before graph execution
- **WHEN** a query schema references a field, relation, or aggregation not present in backend catalogs
- **THEN** the backend rejects the request instead of compiling or executing an unrestricted graph query

### Requirement: The backend SHALL expose a stable workbench HTTP contract independent of specific UI containers
The backend SHALL expose a small set of protocol-driven endpoints for catalog, query, delta preview, and delta execution instead of adding one transport endpoint per renderer variation.

#### Scenario: New renderer reuses existing protocol endpoints
- **WHEN** a new pre-defined renderer such as a geo-map or calendar is introduced
- **THEN** the backend continues to serve it through the existing workbench protocol endpoints and extends catalogs/adapters rather than introducing a renderer-specific read/write transport surface

### Requirement: The backend SHALL keep dynamic querying and writing bounded by the normalized PMO schema and actor permissions
The backend SHALL only expose cataloged projections and writable commands mapped to the normalized PMO schema, and SHALL evaluate visibility and write legality in the context of the current actor.

#### Scenario: Derived label field is readable but not directly writable
- **WHEN** a client reads `requirement.owner.displayName` and then attempts to submit a delta changing that derived field directly
- **THEN** the backend rejects the delta because the writable command catalog only permits canonical requirement write targets such as `ownerId`

### Requirement: The backend SHALL expose precise catalog metadata so clients do not guess field or renderer behavior
The backend SHALL return field, renderer, and command metadata with enough detail to drive legal query construction and editor configuration without widget-side guessing.

#### Scenario: Table editor metadata comes from catalog
- **WHEN** the client loads the workbench catalog for a requirement data-grid renderer
- **THEN** the response includes field labels, value types, writable flags, supported filter operators, editor hints, and enum options needed to render and validate the block

### Requirement: The backend SHALL enforce preview/execute concurrency and idempotency for deltas
The backend SHALL validate target entity versions during preview and execute, and SHALL make execute idempotent for a caller-supplied idempotency key.

#### Scenario: Execute is rejected after target version drifts
- **WHEN** a client previews a delta against requirement version `3`, another write changes that requirement to version `4`, and the client then executes the old preview
- **THEN** the backend rejects execute as a version conflict instead of silently overwriting the newer state

### Requirement: The backend SHALL define refresh semantics after successful mutation execution
The backend SHALL return an explicit refresh policy after mutation execution so the client knows whether to apply a patch only, requery by schema id, or replace the entire visible slice.

#### Scenario: Derived ordering change forces requery
- **WHEN** a mutation changes a field that can affect the current slice ordering, grouping, or derived labels
- **THEN** the backend returns a refresh policy that instructs the client to requery the affected slice instead of relying only on a local patch

### Requirement: The backend SHALL resolve a concrete actor for protocol-driven writes
The backend SHALL resolve the current actor from a defined source order and SHALL reject protocol-driven writes when no writable actor context is available.

#### Scenario: Anonymous actor cannot execute write
- **WHEN** a delta preview or execute request arrives without an authenticated actor, demo actor header, or configured demo fallback
- **THEN** the backend rejects the write request instead of inferring an actor implicitly

#### Scenario: Demo actor header is accepted by browser clients
- **WHEN** a browser client sends a protocol-driven write request using the phase-1 `X-Demo-Actor-Id` header
- **THEN** the backend accepts the header through CORS and resolves the actor from that header before falling back to anonymous behavior

### Requirement: The backend OpenAPI contract SHALL remain consumable by the shared generated contract layer
When new workbench schemas are added to the backend OpenAPI document, the repository's shared contract generation layer SHALL also export them for frontend consumption.

#### Scenario: New workbench schema is available in shared generated exports
- **WHEN** a new workbench request or response schema is introduced in `apps/api/openapi/openapi.yaml`
- **THEN** the generated shared contract outputs include a frontend-consumable export for that schema instead of leaving it unreachable behind an outdated alias list
