## ADDED Requirements

### Requirement: The workbench SHALL render only approved slice families
The workbench runtime SHALL render only whitelisted enterprise slice families and SHALL reject arbitrary UI element trees from the model.

Approved slice families:

- `editable_table`
- `tree_table`
- `gantt`
- `kanban`
- `report`
- `form`
- `workflow`
- `approval_flow`

#### Scenario: Requirement pool opens as a list slice only
- **WHEN** the assistant returns a render contract for `展示需求池`
- **THEN** the workbench renders an `editable_table` slice and does not fabricate unrelated gantt, kanban, or dashboard slices

### Requirement: The workbench SHALL maintain topic-scoped slice compositions
The runtime SHALL persist workbench state as topic-scoped compositions keyed by stable topic identity.

#### Scenario: Same conversation stores multiple topic compositions
- **WHEN** a user opens a requirement-pool topic and later opens a project-dashboard topic
- **THEN** the system persists both topic compositions under the same conversation while showing only the active one

### Requirement: The workbench SHALL support controlled slice operations
The runtime SHALL update topic compositions only through the sanctioned operations `replace_topic`, `append_slice`, `patch_slice`, and `remove_slice`.

#### Scenario: Same-topic gantt request appends a slice
- **WHEN** the active topic is the requirement pool and the user asks for a gantt representation of the same pool
- **THEN** the runtime appends a `gantt` slice below the existing list slice

#### Scenario: Same-topic approver change patches a slice
- **WHEN** the active topic is the requirement pool and the user asks to add the approver field
- **THEN** the runtime patches the existing requirement list slice instead of replacing the whole topic

#### Scenario: Cross-topic project dashboard replaces the visible composition
- **WHEN** the active topic is the requirement pool and the user asks for the project dashboard
- **THEN** the runtime applies `replace_topic` and removes the requirement-pool slices from view

### Requirement: The layout runtime SHALL own grid placement
The runtime SHALL place slices through a controlled grid system rather than raw model coordinates.

#### Scenario: Table slice defaults to a full-width block
- **WHEN** an `editable_table` slice is added without an explicit user resize state
- **THEN** the runtime places it as a full-width block row

#### Scenario: Report slice may default to inline-block
- **WHEN** a `report` slice is added without prior layout overrides
- **THEN** the runtime may place it as an inline-block slice within the approved grid span rules
