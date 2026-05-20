# knowledge-assistant Specification

## Purpose
TBD - created by archiving change build-ismart-ai-workspace-demo. Update Purpose after archive.
## Requirements
### Requirement: The system SHALL answer knowledge questions using local retrieval results
For knowledge-oriented questions, the system SHALL retrieve relevant knowledge documents from the local knowledge store and compose the response from those results.

#### Scenario: Career guidance answer uses local knowledge documents
- **WHEN** a user asks what an intern should do to transition into a PMO role
- **THEN** the system retrieves relevant role or onboarding knowledge entries and uses them to compose the answer

### Requirement: The system SHALL attach citations to knowledge responses
Every knowledge-based answer SHALL include one or more citations containing a source title and supporting snippet unless no relevant knowledge hit is found.

#### Scenario: Knowledge answer shows sources
- **WHEN** a user asks about leadership views or role guidance and the system finds matching knowledge entries
- **THEN** the response includes citations that can be rendered in the UI

### Requirement: The system SHALL allow lightweight workspace support for knowledge answers
Knowledge intent SHALL support a lightweight workspace presentation mode that can render a summary card and citation list without requiring a full dashboard layout. The workspace branching rule SHALL be deterministic in MVP.

#### Scenario: Knowledge answer opens a lightweight card for rich supporting information
- **WHEN** the answer includes 2 or more citations or the user asks for steps, a checklist, a summary, a learning path, or a project-context breakdown
- **THEN** it renders a `knowledge_brief` workspace with a summary widget and citation list widget

#### Scenario: Simple knowledge answer remains chat-only
- **WHEN** the answer is short-form guidance and includes fewer than 2 citations without requiring structured breakdown
- **THEN** it skips workspace creation and provides citations directly in chat

### Requirement: The system SHALL record retrieval hits for explainability
The system SHALL persist which knowledge documents were matched for each knowledge query so the demo can explain how the answer was grounded.

#### Scenario: Retrieval record is stored
- **WHEN** the system resolves a knowledge intent with matching documents
- **THEN** it stores a retrieval-hit record containing the query and matched document identifiers

