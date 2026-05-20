# frontend-verification-for-redesign Specification

## Purpose
Define the mandatory verification layers and automated journeys for the redesigned chat-first workbench experience.
## Requirements
### Requirement: The redesign SHALL define mandatory unit and integration coverage before implementation
The project SHALL treat shell-stage logic, play-activation logic, topic continuity, and workbench-slice operations as required unit or integration coverage before implementation is considered complete.

#### Scenario: Playback policy maps to unit tests
- **WHEN** the system implements staged render proposals, play activation, same-topic patch rules, or cross-topic replacement rules
- **THEN** those behaviors are covered by `logic-unit` tests

#### Scenario: Shell and workbench interactions map to integration tests
- **WHEN** the system wires centered chat, play activation, hide/show behavior, and block-level workbench interactions together
- **THEN** those behaviors are covered by `integration` tests

### Requirement: The redesign SHALL define mandatory Playwright end-to-end journeys
The project SHALL treat the redesign as incomplete until automated journeys cover the split between temporary AI workbench behavior and persistent personal workbench behavior.

#### Scenario: Personal save and edit journeys are covered
- **WHEN** implementation reaches stable save actions, tab ids, and edit-mode affordances
- **THEN** Playwright covers save-to-my-workbench, tab rendering, edit-mode authoring, and preview-mode persistence

#### Scenario: Temporary AI workbench remains non-authoring in browser automation
- **WHEN** Playwright opens an active AI workbench result before any personal save flow
- **THEN** block drag handles and resize handles are absent on that temporary surface

#### Scenario: Saved snapshots remain one-to-one after navigation
- **WHEN** Playwright saves the visible AI workbench and then navigates to `我的工作台`
- **THEN** the selected personal tab renders the same ordered block set and titles as the source AI workbench composition

#### Scenario: Personal tab overflow remains reachable
- **WHEN** Playwright creates enough saved snapshots to overflow one visible tab row
- **THEN** the tab strip remains horizontally navigable and every saved tab stays reachable

#### Scenario: Edit and preview mode split is enforced
- **WHEN** Playwright switches a personal snapshot from preview to edit and then back to preview
- **THEN** drag and resize are enabled only in edit mode, disabled in preview mode, and the edited layout remains visible after returning to preview

#### Scenario: Cross-surface navigation preserves owned state
- **WHEN** Playwright navigates from `AI助手` to `我的工作台` and back
- **THEN** the personal saved tabs persist and the assistant surface restores its prior conversation-scoped temporary state

### Requirement: Test scope SHALL remain traceable to shell behaviors
Each test in the redesign SHALL map back to a shell stage rule, topic-scoping rule, slice operation rule, block interaction rule, or approved user journey.

#### Scenario: Added Playwright case maps to an approved journey
- **WHEN** a downstream agent adds a new Playwright case
- **THEN** that case can be mapped to a listed playback, replacement, append, configure, or hide/show rule in this specification

