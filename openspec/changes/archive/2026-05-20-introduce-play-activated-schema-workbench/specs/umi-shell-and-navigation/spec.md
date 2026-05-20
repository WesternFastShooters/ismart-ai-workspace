## MODIFIED Requirements

### Requirement: The system SHALL run the AI workspace under a UmiJS conversation shell
The frontend implementation SHALL use `UmiJS` as the application shell framework, but the AI workspace route SHALL behave as a conversation shell rather than a permanently populated analytics shell.

#### Scenario: Main AI route loads under UmiJS shell
- **WHEN** a user opens the AI workspace entry route
- **THEN** the page is rendered through a UmiJS-managed shell

### Requirement: The system SHALL render a collapsible history rail plus conditional workbench layout
The AI workspace page SHALL render a left conversation-history rail, a central chat stage, and a conditional right workbench that only appears after activation of a renderable assistant turn.

#### Scenario: Hidden-workbench layout shows history and centered chat
- **WHEN** no workbench is active
- **THEN** the UI shows the conversation-history rail and a centered chat stage without a rendered right workbench

#### Scenario: Open-workbench layout shows docked chat plus right stage
- **WHEN** a renderable turn has been played
- **THEN** the UI shows the conversation-history rail, a docked chat stage, and the right workbench

### Requirement: The left rail SHALL own conversation history and collapse behavior
The left rail SHALL be system-owned and SHALL manage conversation history visibility, active conversation selection, and expand/collapse behavior.

#### Scenario: User collapses history rail
- **WHEN** the user collapses the history rail
- **THEN** the chat stage remains usable and the conversation list is hidden behind its collapsed control

### Requirement: The route structure SHALL remain fixed for the first UmiJS implementation
The first UmiJS implementation SHALL support `/ai/workspace` and `/ai/workspace/:conversationId` as the only required AI workspace routes.

#### Scenario: Conversation route scopes the shell
- **WHEN** the user opens `/ai/workspace/:conversationId`
- **THEN** the shell resolves the conversation context from the route and renders the history rail, chat stage, and conditional workbench in that scope
