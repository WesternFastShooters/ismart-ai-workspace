## ADDED Requirements

### Requirement: Every rendered slice SHALL be wrapped by a block container
Every workbench slice SHALL be rendered inside a system-owned block container that manages hover, selection, drag, resize, and menu interactions.

#### Scenario: Hover reveals management affordances
- **WHEN** the user hovers a workbench slice
- **THEN** the block container shows a settings icon at the top-right and a drag handle at the top-center

#### Scenario: Selection reveals resize handles
- **WHEN** the user clicks a workbench slice
- **THEN** the block container becomes selected and shows resize handles

### Requirement: The block container SHALL expose configure, duplicate, and delete actions
The settings menu for each block SHALL expose `配置`, `复制`, and `删除`.

#### Scenario: Configure opens a drawer
- **WHEN** the user chooses `配置` from a slice menu
- **THEN** a configuration drawer opens from the right edge of the workbench and the workbench content is pushed left

#### Scenario: Duplicate clones one slice
- **WHEN** the user chooses `复制` from a slice menu
- **THEN** the runtime creates a new slice with a new stable id and preserves the original slice

#### Scenario: Delete removes only the targeted slice
- **WHEN** the user chooses `删除` from a slice menu
- **THEN** the runtime removes only that slice from the active topic composition

### Requirement: Drag and resize changes SHALL persist within the active topic composition
User-driven block reorder and size changes SHALL persist as part of the active topic's layout state.

#### Scenario: Drag reorder is preserved
- **WHEN** the user drags a gantt slice below a report slice or above another block
- **THEN** the reordered position persists when the topic remains active or is reopened later

#### Scenario: Resize clamps to allowed bounds
- **WHEN** the user resizes an inline-block report slice
- **THEN** the runtime stores the new span only if it stays within the allowed grid bounds for that slice family
