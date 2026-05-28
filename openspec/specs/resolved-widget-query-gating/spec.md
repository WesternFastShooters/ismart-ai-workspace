# resolved-widget-query-gating Specification

## Purpose
Define the query-resolution gate that prevents protocol workbench widgets from mounting before data has been normalized, validated, executed, and resolved into renderer payloads.

## Requirements
### Requirement: Protocol workbench widgets SHALL resolve data before visible mount
The system SHALL treat protocol widget schemas as candidate configurations until the corresponding query has been normalized, validated, executed, and resolved into renderer data. The AI workbench SHALL mount only widgets backed by resolved slice payloads.

#### Scenario: First render mounts only after data resolves
- **WHEN** the agent produces a requirement table candidate with visible columns and sort metadata
- **THEN** the system resolves the query and mounts the table widget only after the slice payload has been fetched successfully

#### Scenario: Follow-up column change re-resolves before patching
- **WHEN** the active requirement table is updated to add another legal column
- **THEN** the system resolves a new query for the updated widget config and patches the visible widget only after the new slice payload is available

### Requirement: Protocol query resolution SHALL use bounded repair retries
The system SHALL attempt candidate protocol query resolution through bounded retries that preserve renderer legality and data availability.

#### Scenario: Repairable schema error triggers a second attempt
- **WHEN** the first query attempt fails because a candidate field or sort is no longer legal in the current catalog
- **THEN** the system retries with a repaired schema derived from structured validation feedback instead of mounting a failed widget

#### Scenario: Final fallback schema is attempted before suppression
- **WHEN** the repaired query still cannot be resolved
- **THEN** the system attempts one final block-owned fallback schema before declaring the widget unresolved

### Requirement: Repeated protocol query failure SHALL suppress widget mount
If protocol query resolution exhausts its retry budget without a successful fetch, the system SHALL suppress the candidate widget and emit a controlled failure outcome instead of rendering an empty container.

#### Scenario: Retry exhaustion prevents empty widget shells
- **WHEN** all configured resolution attempts fail for a candidate widget
- **THEN** the AI workbench does not mount that widget and the turn returns a failure result explaining that data resolution did not succeed

### Requirement: Every protocol block family SHALL define a canonical fallback schema
Each protocol renderer/block family SHALL expose a minimum legal schema that can be used as the final automatic fallback during query resolution.

#### Scenario: Requirement grid falls back to canonical required fields
- **WHEN** optional requirement columns or sort rules become invalid during resolution
- **THEN** the system retries with the requirement grid fallback schema built from the canonical required fields for that block family
