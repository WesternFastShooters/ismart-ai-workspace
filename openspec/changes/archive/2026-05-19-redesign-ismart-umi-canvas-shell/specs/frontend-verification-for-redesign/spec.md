## ADDED Requirements

### Requirement: The redesign SHALL define mandatory unit and integration coverage before implementation
The project SHALL treat pane-state logic, route scoping, and canvas interaction rules as required unit or integration coverage before code implementation is considered complete.

#### Scenario: Canvas visibility policy maps to unit tests
- **WHEN** the system implements open/collapse/hidden transitions, auto-open rules, or view mode eligibility
- **THEN** those behaviors are covered by `logic-unit` tests

#### Scenario: Pane interaction maps to integration tests
- **WHEN** the system wires the assistant panel, conversation scope, and workspace canvas together
- **THEN** the auto-open, non-open, and route-scope behaviors are covered by `integration` tests

### Requirement: The redesign SHALL define mandatory Playwright end-to-end journeys
The project SHALL treat the redesigned shell as incomplete until the approved desktop interaction journeys are automated with Playwright.

#### Scenario: Core shell journey coverage exists
- **WHEN** implementation reaches stable test ids and deterministic pane state
- **THEN** Playwright covers route load, bug query canvas open, canvas collapse, follow-up patch while collapsed, approval flow patching, and conversation isolation

### Requirement: Test scope SHALL remain traceable to shell behaviors
Each test in the redesign SHALL map back to a shell behavior, canvas lifecycle rule, route-scoping rule, or approved journey so downstream coding does not invent broad unbounded test suites.

#### Scenario: Added Playwright case maps to an approved journey
- **WHEN** a downstream agent adds a new Playwright case
- **THEN** that case can be mapped to a listed shell journey or approved interaction rule in this change
