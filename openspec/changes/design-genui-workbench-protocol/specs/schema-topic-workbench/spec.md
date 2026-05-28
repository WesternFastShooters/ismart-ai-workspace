## MODIFIED Requirements

### Requirement: The workbench SHALL render approved slice families with backend-provided slice schema
The workbench SHALL continue to render only approved slice families, but each family MAY receive backend-provided slice schema describing runtime-approved fields, dimensions, capabilities, and labels.

#### Scenario: Dynamic table columns still stay inside approved family bounds
- **WHEN** the assistant requests a requirement table with an extra approved field such as `risk_count`
- **THEN** the runtime still renders the approved `table` family and uses backend-provided column schema rather than arbitrary model-authored JSX

### Requirement: Slice-level editing SHALL compile to backend-owned command types
When a visible slice is editable, the UI SHALL not invent an ad hoc endpoint for that generated shape. It SHALL translate the interaction into a backend-owned command type.

#### Scenario: Gantt drag emits controlled command
- **WHEN** the user drags a task bar in an approved gantt slice
- **THEN** the client translates the change into a controlled backend command such as `move_schedule` instead of mutating local business truth directly
