## ADDED Requirements

### Requirement: The system SHALL run the AI workspace under a UmiJS application shell
The frontend implementation SHALL use `UmiJS` as the application shell framework for routing, layout composition, and top-level provider mounting.

#### Scenario: Main AI route loads under UmiJS shell
- **WHEN** a user opens the AI workspace entry route
- **THEN** the page is rendered through a UmiJS-managed shell rather than a standalone Vite-only app container

### Requirement: The system SHALL render a three-zone desktop shell
The AI workspace page SHALL render a left global navigation zone, a center assistant panel, and a right workspace canvas zone.

#### Scenario: Desktop shell shows three zones
- **WHEN** the page loads on desktop width
- **THEN** the UI shows `global-nav`, `assistant-panel`, and `workspace-canvas` as distinct surfaces

### Requirement: The global navigation SHALL be system-owned and route-aware
The left navigation SHALL be part of the application shell and SHALL own product branding, section entries, active route state, and secondary settings actions.

#### Scenario: Navigation highlights active entry
- **WHEN** the user is on the AI workspace route
- **THEN** the AI assistant entry in the global navigation is visually marked active

### Requirement: The route structure SHALL be fixed for the first shell rewrite
The first UmiJS implementation SHALL support `/ai/workspace` and `/ai/workspace/:conversationId` as the only required AI workspace routes.

#### Scenario: Conversation route scopes the shell
- **WHEN** the user opens `/ai/workspace/:conversationId`
- **THEN** the shell resolves the conversation context from the route and renders the assistant panel and canvas in that scope
