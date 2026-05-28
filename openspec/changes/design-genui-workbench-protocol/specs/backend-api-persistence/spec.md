## MODIFIED Requirements

### Requirement: The backend SHALL expose a metadata-driven workbench query surface in addition to fixed topic endpoints
The backend SHALL evolve beyond fixed topic DTO endpoints by exposing a metadata-driven workbench protocol that allows approved runtime variation in fields, filters, sort, grouping, and slice family while remaining grounded in backend-owned entity definitions.

#### Scenario: Requirement workbench requests dynamic approved fields
- **WHEN** the frontend asks for a requirement table with a runtime-selected set of approved fields
- **THEN** the backend validates those fields against a backend-owned catalog and returns a slice schema plus data payload rather than requiring a bespoke endpoint for that exact column set

### Requirement: The backend SHALL keep GenUI mutation semantics finite and approval-aware
The backend SHALL support editable generated views through a finite command protocol rather than requiring one bespoke write endpoint per generated UI shape.

#### Scenario: Editable generated slice compiles to a finite backend command
- **WHEN** the user edits a requirement status in a generated table or drags a task in a generated gantt
- **THEN** the frontend submits a backend-owned command type and the backend validates, approves if needed, persists, and returns canonical patch data
