## ADDED Requirements

### Requirement: The web app SHALL consume backend APIs for business data
The frontend SHALL retrieve primary business data through API client adapters instead of frontend-owned business repositories over IndexedDB.

#### Scenario: Requirement pool render is backend-backed
- **WHEN** a user asks to display the requirement pool
- **THEN** the web app retrieves the requirement data from backend APIs before rendering the workspace slices

### Requirement: IndexedDB SHALL be narrowed to client-local state only
The frontend MAY keep IndexedDB for client-local state such as staged render state, local UI cache, or personal workbench local edits, but SHALL NOT use it as the authoritative store for business entities.

#### Scenario: Local workspace UI state remains browser-owned
- **WHEN** the user hides the temporary AI workbench or edits a saved local personal snapshot
- **THEN** the UI-local state may remain in browser persistence without reintroducing browser-owned business truth

### Requirement: Frontend orchestration SHALL preserve the current interaction model while swapping data adapters
The browser-side orchestration flow SHALL continue to support staged render, same-topic append, and approval-gated writes even after replacing direct repositories with API clients.

#### Scenario: Approved bug creation still patches the active workspace
- **WHEN** a user approves a pending create-bug action
- **THEN** the frontend executes the backend write through an API client and still applies the resulting workbench patch to the active topic composition

### Requirement: The frontend SHALL not silently fall back to browser-owned business repositories
If a backend request fails or the API is unavailable, the frontend SHALL surface a controlled error or retry state rather than silently serving business data from deprecated browser-owned repositories.

#### Scenario: Backend outage does not re-enable Dexie business truth
- **WHEN** the requirement pool API request fails
- **THEN** the user sees an error or retry path and the frontend does not resurrect frontend-owned business repositories as a hidden fallback
