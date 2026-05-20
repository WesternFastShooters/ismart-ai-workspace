## ADDED Requirements

### Requirement: Schema-driven forms SHALL render through Formily
All dynamic form slices in the workbench SHALL be rendered through a `Formily` adapter over approved `Ant Design` fields rather than raw model-generated input trees.

#### Scenario: Requirement create flow appends a Formily form slice
- **WHEN** the user asks to create a requirement from within an active requirement topic
- **THEN** the workbench appends a `form` slice rendered through Formily below the existing requirement slices

### Requirement: Behavioral slices SHALL remain system-owned
Workflow and approval-flow slices SHALL be rendered through system-owned components with controlled props and MUST NOT be emitted as arbitrary UI markup by the model.

#### Scenario: Approval flow renders through approved component
- **WHEN** a render contract requests an approval-flow slice
- **THEN** the runtime renders the approved approval component rather than arbitrary generated markup

### Requirement: Forms and behavioral slices SHALL respect write-approval policy
Rendering a form or workflow slice SHALL NOT bypass the requirement that business mutations execute only after explicit user approval.

#### Scenario: Form submission still enters approval state
- **WHEN** a user submits a create-bug or create-requirement form from the workbench
- **THEN** the system creates or updates the pending approval state before any mutation is executed
