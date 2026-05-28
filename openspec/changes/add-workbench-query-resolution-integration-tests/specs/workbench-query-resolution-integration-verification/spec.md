## ADDED Requirements

### Requirement: The system SHALL verify the query-resolution chain through cross-layer integration tests
The project SHALL maintain deterministic integration coverage for the chain from frontend candidate widget schema generation, through backend query normalization and constrained graph execution, to frontend resolved widget rendering.

#### Scenario: Requirement table candidate resolves through the full chain
- **WHEN** the frontend produces a legal requirement table candidate schema with approved columns and sort metadata
- **THEN** automated integration coverage proves that the backend executes the corresponding constrained query and the frontend mounts the resolved table payload

### Requirement: The integration suite SHALL cover bounded query repair outcomes
The project SHALL verify the repair-retry contract with dedicated integration scenarios for direct success, repair success, fallback success, and retry-exhaustion suppression.

#### Scenario: Invalid optional field succeeds through repair retry
- **WHEN** the frontend candidate schema includes one optional field that the backend now reports as illegal with structured repair hints
- **THEN** integration coverage proves that the frontend retries with the repaired schema and mounts the resolved widget instead of failing the visible render

#### Scenario: Invalid schema succeeds through canonical fallback
- **WHEN** the candidate schema still cannot resolve after a repair attempt but the block family fallback schema remains legal
- **THEN** integration coverage proves that the system retries with the canonical fallback schema and mounts the resolved minimal widget

#### Scenario: Retry exhaustion suppresses the candidate widget
- **WHEN** candidate, repair, and fallback attempts all fail for the same protocol widget
- **THEN** integration coverage proves that the visible workbench suppresses the widget and does not render an empty shell

### Requirement: Integration scenarios SHALL remain traceable to the query-resolution verification matrix
Each automated case added for this chain SHALL map back to a stable query-resolution scenario id so future refactors do not silently drop coverage classes.

#### Scenario: Added integration case declares its verification id
- **WHEN** a downstream agent adds a frontend integration, backend integration, or browser journey for query resolution
- **THEN** the test case or adjacent documentation identifies the corresponding query-resolution matrix scenario id
