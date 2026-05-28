## MODIFIED Requirements

### Requirement: The system SHALL normalize each user turn into a structured orchestration result
The system SHALL process each user message into a structured result containing an intent classification, ordered plan steps, zero or more tool calls, an assistant reply, and an optional render contract that declares whether the turn is chat-only, manually playable, or immediately applicable to the active workbench.

Renderable protocol workbench turns SHALL be considered mountable only after their candidate widget schemas have resolved into successful slice payloads. A turn MAY still be renderable in intent, but it SHALL NOT emit a visible protocol widget patch until query resolution succeeds.

#### Scenario: Query turn produces a playable render contract
- **WHEN** a user asks to view the requirement pool while no workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=manual_play`

#### Scenario: Open-workbench follow-up produces an immediate render contract
- **WHEN** a user continues an active requirement-pool topic while the workbench is open
- **THEN** the system returns an assistant reply plus a render contract with `hasRenderableSchema=true` and `activationMode=immediate_apply`

#### Scenario: Pure chat turn produces no render contract
- **WHEN** a user asks for general PMO guidance without requiring data slices
- **THEN** the system returns an assistant reply with no required render contract

#### Scenario: Unresolved protocol widget does not become a visible render result
- **WHEN** the orchestrator identifies a protocol widget candidate but query resolution exhausts retries without successful data fetch
- **THEN** the system returns the turn as non-mountable and does not emit a visible widget patch for that candidate

### Requirement: Business-domain tool execution SHALL go through backend-facing adapters
The browser-side orchestrator MAY remain in the web app for MVP, but every business-domain read or write tool for bugs, requirements, revenue, and knowledge SHALL execute through typed backend API adapters rather than directly querying browser-owned business repositories.

Protocol-driven widget reads SHALL pass through the backend query-resolution path before becoming visible workspace slices.

#### Scenario: Query orchestration uses backend adapters
- **WHEN** the user asks to display the requirement pool or a revenue summary
- **THEN** the orchestrator resolves the intent and obtains business data through backend API clients instead of Dexie-backed business repositories

#### Scenario: Approved write orchestration uses backend adapters
- **WHEN** the user approves a pending create-bug action
- **THEN** the orchestrator executes the mutation through a backend API adapter and consumes the API response as the source for the resulting workspace patch

#### Scenario: Protocol widget mount waits for backend query resolution
- **WHEN** the orchestrator produces a protocol data-grid widget candidate for the active workbench
- **THEN** it waits for the backend-backed query resolution result and mounts the widget only if the slice payload resolves successfully
