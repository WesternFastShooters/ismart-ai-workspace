## ADDED Requirements

### Requirement: The system SHALL support deterministic canvas visibility states
The right workspace surface SHALL support exactly three visibility states: `hidden`, `open`, and `collapsed`.

#### Scenario: First workspace-producing turn opens canvas
- **WHEN** a user issues a turn that creates or activates a workspace
- **THEN** the canvas becomes visually `open`

#### Scenario: Chat-only turn does not force reopen
- **WHEN** the current turn produces no workspace command
- **THEN** the system leaves the current canvas visibility state unchanged

### Requirement: Manual canvas collapse SHALL not discard workspace state
When a user collapses the canvas, the current active workspace and future patches SHALL continue to update in state even though the full canvas is not visible.

#### Scenario: Patch arrives while canvas is collapsed
- **WHEN** a follow-up query patches the active workspace while the canvas is collapsed
- **THEN** the patch is preserved and rendered when the user re-expands the canvas

### Requirement: Manual hidden state SHALL suppress same-domain auto-reopen but not new cross-domain activation
When a user explicitly closes the canvas to `hidden`, same-domain follow-up patch updates SHALL remain hidden until the user restores the canvas. A later same-domain full query that creates or activates a new workspace SHALL auto-open the canvas, and a later cross-domain workspace activation SHALL also auto-open it because the active business context changed.

#### Scenario: Same-domain patch stays hidden after manual close
- **WHEN** the canvas is manually set to `hidden` and a same-domain follow-up patches the current workspace
- **THEN** the workspace state updates without visually reopening the canvas

#### Scenario: Same-domain full query reopens hidden canvas
- **WHEN** the canvas is manually set to `hidden` and a later same-domain full query creates or activates a new workspace result
- **THEN** the canvas auto-opens for that new active workspace

#### Scenario: Cross-domain workspace creation reopens hidden canvas
- **WHEN** the canvas is manually set to `hidden` and a later turn creates or activates a workspace in a different domain
- **THEN** the canvas auto-opens for the new active workspace

### Requirement: The canvas SHALL own a workspace chrome layer above schema content
The workspace canvas SHALL render a system-owned chrome area containing workspace title, context badge, view switcher, and canvas actions before rendering schema-driven widget regions.

#### Scenario: Canvas chrome remains visible regardless of workspace template
- **WHEN** the active workspace changes from bug to revenue or knowledge
- **THEN** the canvas chrome remains in the same owned position while only the content regions change

### Requirement: View modes SHALL be constrained by workspace domain
The system SHALL expose only allowed view modes for the active workspace domain and SHALL NOT invent unsupported modes from model output.

#### Scenario: Revenue workspace restricts view modes
- **WHEN** the active workspace uses the `revenue_dashboard` template
- **THEN** the canvas exposes only the allowed revenue view modes defined by the system

#### Scenario: Unsupported view mode stays disabled or absent
- **WHEN** a template does not support a view mode such as `gantt` or `tree`
- **THEN** the UI disables or omits that view rather than rendering a guessed fallback
