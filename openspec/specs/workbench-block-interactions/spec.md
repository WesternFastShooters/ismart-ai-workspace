# workbench-block-interactions Specification

## Purpose
Define the selectable block container used around each rendered workbench slice and its supported direct-manipulation affordances.
## Requirements
### Requirement: Every rendered slice SHALL be wrapped by a block container
Each visible workbench slice SHALL live inside a system-owned block shell, but block-shell affordances SHALL now vary by surface:

- temporary AI workbench: non-authoring
- personal workbench preview: non-authoring
- personal workbench edit: authoring enabled

#### Scenario: AI workbench block is non-authoring
- **WHEN** a slice is rendered inside the temporary AI workbench
- **THEN** drag and resize affordances are absent even if the block is selected

### Requirement: The block container SHALL expose configure, duplicate, and delete actions
Configure, duplicate, and delete actions SHALL belong to `我的工作台` edit mode. They SHALL NOT be treated as default authoring actions on the temporary AI workbench.

#### Scenario: Personal edit mode exposes authoring actions
- **WHEN** the user switches `我的工作台` into edit mode
- **THEN** block-level authoring actions become available for the selected personal snapshot

### Requirement: Drag and resize changes SHALL persist within the active topic composition
Drag and resize persistence SHALL apply only to editable personal workbench snapshots. The temporary AI workbench SHALL not write layout changes through drag or resize.

#### Scenario: Personal edit persists resized layout
- **WHEN** the user resizes a block in `我的工作台` edit mode
- **THEN** the resized layout is stored for that personal snapshot

#### Scenario: Temporary AI workbench does not persist direct-manipulation layout
- **WHEN** the user is viewing the temporary AI workbench
- **THEN** no drag or resize layout persistence is available on that surface

