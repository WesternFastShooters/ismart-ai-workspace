# agent-command-surface Specification

## Purpose
Define how the frontend discovers and submits slash commands while keeping command semantics, approvals, and authorization backend-governed.

## Requirements
### Requirement: The system SHALL support backend-described slash commands
The web app SHALL support slash commands whose metadata is described by the backend rather than by hardcoded browser business rules.

#### Scenario: Frontend discovers available commands from backend metadata
- **WHEN** the user enters `/` in the AI input surface
- **THEN** the frontend can present backend-described commands, summaries, and argument hints without hardcoding all PMO command definitions in the browser

### Requirement: Slash commands SHALL be submitted as structured command envelopes
Slash-command input SHALL be normalized into structured command envelopes before execution.

#### Scenario: Frontend submits a command envelope instead of direct PMO write calls
- **WHEN** the user enters `/create-requirement 支持批量导入`
- **THEN** the frontend submits a command envelope containing the command identifier and raw or structured arguments to the backend gateway instead of directly calling requirement-write APIs

### Requirement: Slash commands SHALL share the same approval and render lifecycle as natural-language runs
The system SHALL treat slash-command turns and natural-language turns as different input modes over the same run model rather than as unrelated execution systems.

#### Scenario: Command-triggered write enters approval state
- **WHEN** a slash command resolves to a write action that requires approval
- **THEN** the backend gateway emits the same approval-requested event model that natural-language turns use

#### Scenario: Command-triggered UI result emits a render contract
- **WHEN** a slash command resolves to a visible workbench result such as showing a requirement table
- **THEN** the backend gateway emits the same restricted render-contract or workspace-patch event model that natural-language turns use

### Requirement: Command execution SHALL remain backend-governed
Command success, failure, authorization, and follow-up behavior SHALL remain backend-governed so the frontend does not become the command executor.

#### Scenario: Unauthorized command does not execute in the browser
- **WHEN** the user submits a command they are not allowed to execute
- **THEN** the backend returns a controlled command/run error and the frontend does not attempt to bypass backend policy with local execution logic
