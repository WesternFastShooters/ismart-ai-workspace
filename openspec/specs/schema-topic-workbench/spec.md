# schema-topic-workbench Specification

## Purpose
Define the controlled slice registry, topic-scoped composition rules, and system-owned layout runtime for the AI workbench.

## Requirements
### Requirement: The workbench SHALL render only approved slice families
The workbench SHALL render only system-approved slice families instead of arbitrary tabs, HTML, or model-generated JSX.

For protocol-driven containers, approval is not sufficient by itself: the slice family SHALL also have resolved widget data before the runtime mounts it in the visible AI workbench.

#### Scenario: Approved schema mounts a whitelisted slice
- **WHEN** the assistant returns a render contract containing an approved slice family
- **THEN** the runtime renders the mapped enterprise component from the slice registry

#### Scenario: Unsupported slice family is rejected
- **WHEN** a render contract contains an unsupported slice family
- **THEN** the runtime declines to render it instead of guessing a fallback component

#### Scenario: Unresolved protocol container is suppressed
- **WHEN** a protocol slice family is approved but its candidate query schema does not resolve data successfully
- **THEN** the runtime suppresses the slice instead of mounting an empty workbench container

### Requirement: The workbench SHALL maintain topic-scoped slice compositions
The active workbench SHALL bind visible slices to a stable topic identity so each topic owns an ordered composition instead of generic shared tabs.

#### Scenario: Requirement topic owns requirement slices only
- **WHEN** the active topic is the requirement pool
- **THEN** the visible composition contains only requirement-related slices until the topic changes

### Requirement: The workbench SHALL support controlled slice operations
The runtime SHALL support controlled `replace_topic`, `append_slice`, `patch_slice`, and `remove_slice` operations against the active topic composition.

#### Scenario: Same-topic append adds a second slice
- **WHEN** the requirement topic is active and the assistant adds a gantt view for that topic
- **THEN** the runtime appends the gantt slice to the existing requirement composition

#### Scenario: Cross-topic replacement discards visible prior composition
- **WHEN** the user switches from requirement topic to project topic
- **THEN** the visible requirement composition is replaced by the new project composition

### Requirement: The layout runtime SHALL own grid placement
The system SHALL own grid placement defaults and bounds, while the model may only request approved layout roles such as `block` or `inline-block`.

#### Scenario: Block slice uses full-width default
- **WHEN** the runtime mounts a table or gantt slice with `block` role
- **THEN** it defaults to the system-defined full-width span instead of arbitrary coordinates
