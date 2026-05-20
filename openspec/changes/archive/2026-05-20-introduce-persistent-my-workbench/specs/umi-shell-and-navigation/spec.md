## MODIFIED Requirements

### Requirement: The system SHALL render a collapsible history rail plus conditional workbench layout
The shell SHALL expose exactly two top-level global destinations:

- `AI助手`
- `我的工作台`

The `AI助手` destination keeps the collapsible history rail and conditional AI workbench. The `我的工作台` destination renders the persistent personal workspace shell.

#### Scenario: Global nav switches between temporary and persistent surfaces
- **WHEN** the user clicks `我的工作台` in the left global navigation
- **THEN** the shell switches from the assistant surface to the persistent personal workbench surface without discarding saved personal snapshots
