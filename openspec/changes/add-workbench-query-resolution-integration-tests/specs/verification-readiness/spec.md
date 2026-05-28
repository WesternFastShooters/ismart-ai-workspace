## ADDED Requirements

### Requirement: Query-resolution bridges SHALL have mandatory integration coverage
The project SHALL treat the protocol query-resolution bridge from frontend candidate schema construction, through backend query execution, to visible resolved render gating as mandatory integration coverage rather than optional test hardening.

#### Scenario: Query-resolution happy path is covered as integration
- **WHEN** the requirement workbench flow generates a legal candidate schema
- **THEN** the integration suite proves orchestrator or runtime resolution, backend query execution, and resolved widget mount without bypassing the API-facing contract

#### Scenario: Query-resolution suppression path is covered as integration
- **WHEN** the candidate schema cannot be resolved even after bounded retries
- **THEN** the integration suite proves that the visible workbench suppresses the widget instead of mounting an empty container
