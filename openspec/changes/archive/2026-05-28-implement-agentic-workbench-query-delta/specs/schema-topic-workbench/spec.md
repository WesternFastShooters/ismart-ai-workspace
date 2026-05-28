## MODIFIED Requirements

### Requirement: The workbench SHALL render pre-defined blocks from protocol-driven payloads
The workbench SHALL continue to render only pre-defined blocks, and each block SHALL consume a renderer-specific payload produced by backend query execution and frontend adapter logic rather than fixed topic DTOs only.

#### Scenario: Requirement table block consumes protocol payload
- **WHEN** the active requirement block is rendered through the protocol-driven path
- **THEN** it receives a renderer-specific payload such as `schema.columns + data.items` and does not need to understand PMO persistence details

### Requirement: Editable pre-defined blocks SHALL emit deltas instead of backend-specific mutations
Editable blocks SHALL convert user interactions into `MutationDelta` and SHALL NOT directly emit backend-specific mutation strings or persistence-specific updates.

#### Scenario: Gantt drag emits move-schedule delta
- **WHEN** the user drags a task bar in an approved gantt block
- **THEN** the block emits a `move_schedule` delta and relies on the backend to compile and execute the corresponding command

### Requirement: Pre-defined blocks SHALL be driven by renderer contracts rather than fixed topic DTOs
Each pre-defined block SHALL declare the renderer contract it consumes and SHALL adapt protocol payloads into view-friendly state without owning backend field legality.

#### Scenario: Requirement table adds one more legal column
- **WHEN** the user asks the requirement table block to add another approved column
- **THEN** the block keeps the same renderer contract and renders the updated payload produced from a new legal `QuerySchema`, without embedding new backend DTO definitions inside the widget

### Requirement: Editable pre-defined blocks SHALL emit shared block action envelopes
Editable blocks SHALL emit a shared `BlockAction` contract for user interactions instead of mutating local DTO arrays or inventing renderer-specific callback payloads ad hoc.

#### Scenario: Table cell edit emits shared action
- **WHEN** the user commits an edit to a writable requirement table cell
- **THEN** the block emits a `cell_edit_committed` action envelope containing the target entity id, field key, and new value for downstream delta construction
