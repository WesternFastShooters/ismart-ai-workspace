## MODIFIED Requirements

### Requirement: The system SHALL keep the workspace hidden until the user explicitly activates a renderable turn
The right workbench SHALL remain a temporary AI workbench. When visible, it SHALL expose workbench-level actions for `保存到我的工作台` and `收起工作台`, but it SHALL remain a non-authoring temporary surface.

#### Scenario: Visible AI workbench offers save action
- **WHEN** a renderable assistant turn has been played and the AI workbench is open
- **THEN** the header shows `保存到我的工作台` next to `收起工作台`

### Requirement: The system SHALL suppress generic workspace chrome and tabs when no active topic exists
The AI workbench SHALL remain topic-scoped and temporary. Persistent tabbed copies belong only to `我的工作台` and SHALL NOT appear in the AI workbench.

#### Scenario: Saved tabs do not appear inside AI workbench
- **WHEN** the user saves a visible AI workbench to `我的工作台`
- **THEN** the AI workbench remains topic-scoped and does not replace its temporary surface with personal saved tabs
