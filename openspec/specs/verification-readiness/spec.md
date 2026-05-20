# verification-readiness Specification

## Purpose
TBD - created by archiving change build-ismart-ai-workspace-demo. Update Purpose after archive.
## Requirements
### Requirement: The system SHALL define verification layers by responsibility
The project SHALL define required verification at the `logic-unit`, `component-unit`, `integration`, and `journey` layers so downstream agents know which behavior belongs to which test layer.

#### Scenario: Pure decision logic maps to logic-unit tests
- **WHEN** a behavior is implemented as pure logic such as intent classification, execution-policy mapping, approval-state transitions, context-anchor resolution, patch reduction, or knowledge branching
- **THEN** the project treats it as required `logic-unit` coverage

#### Scenario: Visible isolated UI maps to component-unit tests
- **WHEN** a behavior is primarily expressed through a single public UI surface such as a pending approval card, conversation list, workspace shell, or knowledge brief
- **THEN** the project treats it as required `component-unit` coverage

### Requirement: The system SHALL define required integration coverage for module bridges
The project SHALL verify the bridges between orchestrator, repositories, approval state, anchors, and workspace patching at the integration layer.

#### Scenario: Approved write flow is covered as integration
- **WHEN** the approved bug creation flow is implemented
- **THEN** the project covers orchestrator -> tool execution -> repository write -> workspace patch as an `integration` test path

#### Scenario: Missing anchor path is covered as integration
- **WHEN** the revenue follow-up path is implemented
- **THEN** the project covers the missing-anchor safe-failure path as an `integration` test path

### Requirement: The system SHALL define mandatory journey flows before end-to-end generation
The project SHALL treat the following user-visible flows as mandatory `journey` scenarios once the system is integration-ready:

- bug query -> propose create bug -> approve -> list patch update
- bug query -> propose create bug -> reject/cancel -> no mutation
- knowledge query -> chat-only answer with citations
- knowledge query -> `knowledge_brief` render
- revenue summary -> follow-up related projects -> appended table
- conversation switch -> isolated message/workspace state

#### Scenario: Journey suite is blocked until readiness exists
- **WHEN** stable test ids, seeded fixtures, and integration wiring are not yet available
- **THEN** the project defers automated `journey` implementation while keeping the scenario definitions mandatory

### Requirement: The system SHALL keep test scope traceable to behavior scope
Each verification artifact SHALL be traceable to a bounded behavior or journey so downstream agents do not invent broad or redundant coverage.

#### Scenario: Test scope maps back to behavior or journey
- **WHEN** a downstream agent adds a unit, component, integration, or journey test
- **THEN** the test can be mapped back to a defined behavior, requirement, or mandatory flow in the spec set

