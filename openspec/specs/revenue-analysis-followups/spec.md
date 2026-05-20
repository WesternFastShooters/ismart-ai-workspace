# revenue-analysis-followups Specification

## Purpose
TBD - created by archiving change build-ismart-ai-workspace-demo. Update Purpose after archive.
## Requirements
### Requirement: The system SHALL render a revenue dashboard for revenue summary queries
When a user asks for organization-level revenue status, the system SHALL create a `revenue_dashboard` workspace containing summary metrics and a revenue trend view.

#### Scenario: Revenue query creates revenue workspace
- **WHEN** a user asks for the current revenue situation of Wallet Technology
- **THEN** the system renders a revenue dashboard with organization summary metrics and a revenue trend representation

### Requirement: The system SHALL support follow-up project queries from revenue context
The system SHALL support a follow-up query that asks for related projects after a revenue summary has already been shown, using the active revenue context anchor.

#### Scenario: Related projects follow-up reuses active revenue context
- **WHEN** a user asks whether there are related projects after viewing a revenue dashboard
- **THEN** the system uses the active revenue context anchor to query related projects

### Requirement: The system SHALL append related project data below existing revenue content
For a valid related-project follow-up, the system SHALL patch the current revenue workspace by appending a project list region below the revenue summary or chart rather than replacing the entire workspace.

#### Scenario: Follow-up appends project table
- **WHEN** a related-project query succeeds for an active revenue workspace
- **THEN** the workspace patch appends a table containing owner, project name, and project time fields below the current revenue content

### Requirement: The system SHALL fail safely when revenue follow-up context is missing
If no valid revenue context anchor exists, the system SHALL not invent related projects and SHALL request clarification or a fresh summary query.

#### Scenario: Follow-up without anchor is rejected safely
- **WHEN** a user asks for related projects without a current or recoverable revenue context
- **THEN** the system asks for clarification or requests that the user first open a revenue summary

