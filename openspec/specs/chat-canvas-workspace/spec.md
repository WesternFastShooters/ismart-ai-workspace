# chat-canvas-workspace Specification

## Purpose
Define when the AI workbench appears, how the chat stage transitions, and how visible workbench content reacts to topic continuity.
## Requirements
### Requirement: The system SHALL keep the workspace hidden until the user explicitly activates a renderable turn
The right workbench SHALL remain a temporary AI workbench. When visible, it SHALL expose workbench-level actions for `保存到我的工作台` and `收起工作台`, but it SHALL remain a non-authoring temporary surface.

#### Scenario: Visible AI workbench offers save action
- **WHEN** a renderable assistant turn has been played and the AI workbench is open
- **THEN** the header shows `保存到我的工作台` next to `收起工作台`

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
The AI workbench SHALL remain topic-scoped and temporary. Persistent tabbed copies belong only to `我的工作台` and SHALL NOT appear in the AI workbench.

#### Scenario: Saved tabs do not appear inside AI workbench
- **WHEN** the user saves a visible AI workbench to `我的工作台`
- **THEN** the AI workbench remains topic-scoped and does not replace its temporary surface with personal saved tabs

