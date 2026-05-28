## MODIFIED Requirements

### Requirement: The browser orchestrator SHALL generate protocol-level query schemas for pre-defined blocks
When the browser-side orchestrator chooses a renderable workbench block, it SHALL generate a legal `QuerySchema` for that block instead of relying only on hard-coded topic endpoints.

#### Scenario: Agent chooses requirement table block with runtime-selected fields
- **WHEN** the user asks for a requirement pool and then asks to add another approved column
- **THEN** the orchestrator reuses the same pre-defined block family and generates a new legal `QuerySchema` reflecting the changed field selection

### Requirement: The browser orchestrator SHALL submit deltas for editable block actions
When the user edits a pre-defined block, the orchestrator or block runtime SHALL convert the interaction into `MutationDelta` and submit it through backend-facing adapters.

#### Scenario: Editable block write uses delta preview and execute
- **WHEN** the user edits a field in a pre-defined editable table block
- **THEN** the client submits a delta preview request and executes the resulting backend-approved command path instead of patching business truth locally

### Requirement: The browser orchestrator SHALL use backend catalog metadata to stay within legal query space
The browser orchestrator SHALL construct or revise `QuerySchema` instances against backend-provided catalog metadata rather than guessing arbitrary field names or write targets.

#### Scenario: Follow-up ask requests an unsupported field
- **WHEN** the user asks to add a field that is not present in the current entity catalog for the selected block
- **THEN** the orchestrator rejects or rewrites the request before submission instead of emitting an illegal schema to the backend

### Requirement: The browser orchestrator SHALL preserve backend-issued query schema identity across edits
The browser orchestrator SHALL retain the canonical `querySchemaId` returned for a protocol-driven slice and SHALL include it in subsequent editable interactions and refresh flows.

#### Scenario: Successful edit triggers schema-aware refresh
- **WHEN** the backend executes a delta and responds with a refresh policy that references the current `querySchemaId`
- **THEN** the client reuses that schema identity to requery or replace the affected slice instead of reconstructing a fresh schema heuristically

### Requirement: The browser orchestrator SHALL switch from text-derived context to slice-derived context once a protocol slice is active
Once a protocol-driven slice has been created, the browser orchestrator SHALL prefer slice metadata, catalog metadata, and `querySchemaId` over re-parsing raw user text to infer write targets or visible fields.

#### Scenario: Edit uses active slice context instead of chat text guess
- **WHEN** the user edits a visible requirement table cell after the protocol-driven slice is already active
- **THEN** the orchestrator derives the write context from the active slice metadata and schema identity rather than guessing the target again from prior natural-language turns

### Requirement: Pre-defined renderer containers SHALL remain stable across legal schema permutations
Protocol-driven renderer containers SHALL render legal schema/data combinations without assuming one fixed topic-specific field order or one fixed sample payload shape.

#### Scenario: Data grid renders reordered columns and mixed row values
- **WHEN** a protocol `data-grid/v1` slice arrives with a legal two-column or multi-column schema whose column order differs from earlier slices
- **THEN** the renderer shows the columns in the supplied order and renders the corresponding row values without hard-coded field-position assumptions

#### Scenario: Kanban and chart render legal empty or sparse payloads
- **WHEN** a legal kanban or chart payload contains empty lanes, zero cards, or sparse chart points
- **THEN** the renderer still produces a stable UI state instead of crashing or requiring topic-specific fallback code

### Requirement: Editable protocol containers SHALL generate requests correctly across legal payload variants
Editable protocol-driven containers SHALL continue to generate correct preview, execute, and refresh requests when visible schema order or edited field selection changes.

#### Scenario: Table edit writes the currently edited field instead of a fixed default field
- **WHEN** the visible data-grid schema is reordered and the user edits a non-first writable column
- **THEN** the generated delta targets the edited field key and preserves `querySchemaId`, `targetVersions`, `previewToken`, and `idempotencyKey`
