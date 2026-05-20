# my-workbench-persistence Specification

## Purpose
TBD - created by archiving change introduce-persistent-my-workbench. Update Purpose after archive.
## Requirements
### Requirement: The system SHALL persist saved personal workbench snapshots
The system SHALL allow the user to save the currently visible AI workbench composition as a persistent personal workbench snapshot in IndexedDB.

#### Scenario: Save action creates a personal snapshot
- **WHEN** the user clicks `保存到我的工作台` while an AI workbench composition is visible
- **THEN** the system stores a one-to-one copy of the visible blocks as a new personal workbench snapshot

### Requirement: The system SHALL present personal snapshots as tabs
The `我的工作台` surface SHALL render saved snapshots as top-level tabs using `Ant Design Tabs`.

#### Scenario: Saved snapshot appears as a new tab
- **WHEN** a save operation succeeds
- **THEN** the personal workspace view can render that saved snapshot as a tab with its copied blocks beneath the tab strip

#### Scenario: Overflowing tabs remain reachable
- **WHEN** the number of saved tabs exceeds the available row width
- **THEN** the tab strip remains horizontally scrollable so every saved snapshot stays reachable

### Requirement: The system SHALL support explicit edit and preview modes per personal snapshot
Each personal workbench snapshot SHALL support `编辑` and `预览` modes, and switching from edit back to preview SHALL preserve the last edited layout and block state.

#### Scenario: Preview keeps the latest edited layout
- **WHEN** the user edits a personal snapshot and switches back to preview
- **THEN** the preview mode shows the updated saved layout instead of reverting to the original copied version

