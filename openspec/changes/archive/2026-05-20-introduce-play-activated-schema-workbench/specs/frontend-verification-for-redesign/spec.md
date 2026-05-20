## MODIFIED Requirements

### Requirement: The redesign SHALL define mandatory unit and integration coverage for playback and topic routing
The project SHALL treat shell-stage logic, play-activation logic, topic continuity, and workbench-slice operations as required unit or integration coverage before implementation is considered complete.

#### Scenario: Playback policy maps to unit tests
- **WHEN** the system implements staged render proposals, play activation, same-topic patch rules, or cross-topic replacement rules
- **THEN** those behaviors are covered by `logic-unit` tests

#### Scenario: Shell and workbench interactions map to integration tests
- **WHEN** the system wires centered chat, play activation, hide/show behavior, and block-level workbench interactions together
- **THEN** those behaviors are covered by `integration` tests

### Requirement: The redesign SHALL define mandatory Playwright journeys for the play-activated workbench
The project SHALL treat the redesign as incomplete until the approved desktop interaction journeys are automated with Playwright.

#### Scenario: Core playback journey coverage exists
- **WHEN** implementation reaches stable test ids and deterministic stage transitions
- **THEN** Playwright covers initial centered chat, staged requirement-pool render, play activation, same-topic append/patch behavior, cross-topic replacement, and block configuration interactions

### Requirement: Test scope SHALL remain traceable to stage, topic, and block behaviors
Each test in the redesign SHALL map back to a shell stage rule, topic-scoping rule, slice operation rule, block interaction rule, or approved user journey.

#### Scenario: Added Playwright case maps to an approved journey
- **WHEN** a downstream agent adds a new Playwright case
- **THEN** that case can be mapped to a listed playback, replacement, append, configure, or hide/show rule in this change
