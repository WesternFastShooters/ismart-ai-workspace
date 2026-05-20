# formily-behavior-components Specification

## Purpose
Define how schema-driven forms and behavioral enterprise components are rendered in the controlled workbench runtime.

## Requirements
### Requirement: Schema-driven forms SHALL render through Formily
The system SHALL use a Formily adapter layer to render approved schema-driven forms instead of letting the model emit raw field JSX or unmanaged form markup.

#### Scenario: Create flow appends a Formily form
- **WHEN** a same-topic follow-up asks to create a requirement
- **THEN** the workbench appends a Formily-backed form slice using approved field definitions

### Requirement: Behavioral slices SHALL remain system-owned
Workflow panels, approval-flow views, and other behavioral enterprise slices SHALL remain system-owned components whose structure and behavior are defined by the application rather than the model.

#### Scenario: Workflow slice uses a whitelisted component
- **WHEN** the assistant requests a workflow or approval-flow slice
- **THEN** the runtime mounts the system-owned component mapped from the whitelisted schema family

### Requirement: Forms and behavioral slices SHALL respect write-approval policy
Schema-driven forms and behavioral enterprise components SHALL still obey the global write-approval rules before persistent mutations execute.

#### Scenario: Submitted create form remains approval gated
- **WHEN** a user submits a generated create form that results in a write action
- **THEN** the system creates or reuses an approval proposal before mutating persisted business data
