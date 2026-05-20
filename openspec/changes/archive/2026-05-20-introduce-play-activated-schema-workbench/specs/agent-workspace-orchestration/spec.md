## MODIFIED Requirements

### Requirement: The system SHALL normalize each user turn into a structured orchestration result with a render contract
The system SHALL process each user message into a structured result containing an intent classification, ordered plan steps, zero or more tool calls, an assistant reply, and an optional render contract that declares whether the turn is chat-only, manually playable, or immediately applicable to the active workbench.

#### Scenario: Query turn produces a playable render contract
- **WHEN** a user asks to view the requirement pool while no workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=manual_play`

#### Scenario: Open-workbench follow-up produces an immediate render contract
- **WHEN** a user continues an active requirement-pool topic while the workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=immediate_apply`

#### Scenario: Pure chat turn produces no render contract
- **WHEN** a user asks for general PMO guidance without requiring data slices
- **THEN** the system returns an assistant reply with no required render contract

### Requirement: The system SHALL stage hidden-state renderable turns instead of auto-opening them
If the workbench is not open at the time a renderable result is produced, the orchestration layer SHALL emit a staged render contract and SHALL NOT treat the turn as an automatic workbench activation.

#### Scenario: Hidden state preserves explicit activation
- **WHEN** the user previously hid the workbench and then asks for a project dashboard
- **THEN** the system emits a staged render contract for that dashboard and waits for explicit play instead of reopening the workbench automatically

#### Scenario: Play targets the clicked staged turn
- **WHEN** multiple staged renderable assistant turns exist while the workbench is hidden
- **THEN** clicking `play` on one message activates the exact render contract attached to that message

### Requirement: The system SHALL attach topic identity to every renderable contract
Every renderable contract SHALL include stable topic metadata so the UI runtime can deterministically decide whether to patch, append, remove, or replace slices.

#### Scenario: Same-topic form append carries topic metadata
- **WHEN** a user asks to create a requirement while the requirement-pool topic is active
- **THEN** the render contract carries the same `topicKey` as the visible requirement-pool topic and requests an append-style slice operation

#### Scenario: Cross-topic dashboard replace carries a new topic key
- **WHEN** a user switches from a requirement-pool topic to a project-dashboard topic
- **THEN** the render contract carries a different `topicKey` and requests replacement of the visible composition
