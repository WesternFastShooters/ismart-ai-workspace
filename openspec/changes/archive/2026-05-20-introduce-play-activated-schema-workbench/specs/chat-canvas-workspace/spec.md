## MODIFIED Requirements

### Requirement: The system SHALL keep the workspace hidden until the user explicitly activates a renderable turn
The right workbench SHALL NOT render on initial load or after chat-only turns. When the assistant returns a renderable schema while the workbench is not open, the UI SHALL expose a `play` action on that assistant message and SHALL wait for explicit user activation before mounting the workbench.

#### Scenario: Initial route shows no workspace surface
- **WHEN** the user opens the AI workspace route with no active rendered topic
- **THEN** the chat is centered and no right workbench surface is rendered

#### Scenario: Renderable turn remains staged before play
- **WHEN** the assistant returns a requirement-pool schema while the shell is in a hidden or centered state
- **THEN** the message shows a `play` action and the workbench does not mount until the user clicks it

### Requirement: The system SHALL animate between centered chat mode and open workbench mode
The shell SHALL use a smooth horizontal transition when switching between centered chat and docked chat plus right workbench. The UI MUST NOT abruptly snap the chat panel to the left.

#### Scenario: Playing a renderable turn docks chat and reveals workbench
- **WHEN** the user clicks `play` on a staged renderable assistant message
- **THEN** the chat narrows with a smooth leftward motion and the right workbench becomes visible

#### Scenario: Hiding the workbench recenters the chat
- **WHEN** the user hides the open workbench
- **THEN** the workbench disappears and the chat returns to centered mode

### Requirement: The system SHALL apply visible-workbench updates by topic continuity
Once the workbench is open, same-topic follow-up turns SHALL patch or append to the active topic composition, while cross-topic turns SHALL replace the visible composition.

#### Scenario: Same-topic follow-up patches the active slice
- **WHEN** the requirement-pool topic is open and the user asks to add an approver column
- **THEN** the active requirement list slice is incrementally patched rather than replaced with an unrelated layout

#### Scenario: Same-topic follow-up appends a new slice
- **WHEN** the requirement-pool topic is open and the user asks to add a gantt view for the same requirement pool
- **THEN** the workbench appends a gantt slice below the existing list slice

#### Scenario: Cross-topic follow-up replaces the current topic
- **WHEN** the requirement-pool topic is open and the user asks for the project dashboard
- **THEN** the requirement-related slices are removed from the visible workbench and the project-dashboard topic is rendered instead

### Requirement: The system SHALL suppress generic workspace chrome and tabs when no active topic exists
The shell SHALL NOT render placeholder dashboards, generic analytics chrome, or alternative tabs such as `gantt`, `kanban`, or `table` when there is no active topic composition.

#### Scenario: No topic means no placeholder analytics surface
- **WHEN** the user has not played any renderable turn yet
- **THEN** the UI does not show empty tables, gantt tabs, kanban tabs, or dashboard placeholders on the right
