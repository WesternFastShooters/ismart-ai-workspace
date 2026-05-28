## MODIFIED Requirements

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
