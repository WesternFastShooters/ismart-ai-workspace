# umi-shell-and-navigation Specification

## Purpose
Define the UmiJS shell composition, left-rail responsibilities, and route ownership for the AI workspace experience.
## Requirements
### Requirement: The system SHALL run the AI workspace under a UmiJS application shell
The AI workspace SHALL be delivered as a UmiJS page shell with app-owned navigation, route ownership, and shell-level state transitions rather than an embedded standalone widget.

#### Scenario: Shell bootstraps through Umi route
- **WHEN** the user navigates to the AI workspace route
- **THEN** the application bootstraps the AI workspace through the Umi shell instead of mounting an isolated micro-view

### Requirement: The system SHALL render a collapsible history rail plus conditional workbench layout
The shell SHALL expose exactly two top-level global destinations:

- `AI助手`
- `我的工作台`

The `AI助手` destination keeps the collapsible history rail and conditional AI workbench. The `我的工作台` destination renders the persistent personal workspace shell.

#### Scenario: Global nav switches between temporary and persistent surfaces
- **WHEN** the user clicks `我的工作台` in the left global navigation
- **THEN** the shell switches from the assistant surface to the persistent personal workbench surface without discarding saved personal snapshots

### Requirement: The left rail SHALL own conversation history and collapse behavior
The left rail SHALL own conversation switching, new-conversation affordances, and collapse or expand behavior for the history list.

#### Scenario: Collapsing the history rail preserves active conversation
- **WHEN** the user collapses the history rail
- **THEN** the active conversation remains unchanged and only the rail presentation changes

#### Scenario: Switching conversation rebinds visible chat state
- **WHEN** the user selects a different conversation in the rail
- **THEN** the shell rebinds visible messages and workbench context to the selected conversation

### Requirement: The route structure SHALL remain fixed for the first UmiJS implementation
The first UmiJS implementation SHALL keep the AI workspace mounted under a fixed route structure so shell behavior, persistence, and test selectors remain deterministic.

#### Scenario: AI workspace route remains stable
- **WHEN** downstream UI work extends the shell
- **THEN** the primary AI workspace route path remains stable unless explicitly revised in a later change

