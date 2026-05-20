## Context

The current OpenSpec for `build-ismart-ai-workspace-demo` successfully hardens orchestration, approval gating, workspace patching, and follow-up anchors. However, it intentionally keeps the frontend shell minimal. The user has now provided a target product direction closer to a real `ismart` middle-platform page:

- `UmiJS` instead of plain Vite app-shell assumptions
- left global navigation matching middle-platform products
- center assistant panel for chat, approval cards, traces, and prompts
- right business canvas with metrics, data views, charts, action cards, and a header chrome
- canvas collapse behavior similar to ChatGPT web canvas

The goal of this change is to fix the frontend architecture and interaction rules so the later UmiJS rewrite does not guess:

- which pane owns which responsibility
- when the right canvas opens or closes
- how workspace schema maps into canvas sections
- how view switching works
- what must be tested at unit, integration, and Playwright levels

## Goals / Non-Goals

**Goals:**

- Standardize the frontend application shell on `UmiJS`.
- Define a deterministic three-zone page layout suitable for a middle-platform desktop experience.
- Preserve the existing agent/workspace protocol while upgrading the shell that renders it.
- Make canvas behavior explicit: auto-open, collapse, expand, restore, and empty-state behavior.
- Define module boundaries, key routes, and implementation order for the frontend rewrite.
- Define the test matrix before implementation, including Playwright journeys.

**Non-Goals:**

- Add new business domains beyond `bug`, `knowledge`, and `revenue`.
- Let the LLM generate arbitrary CSS, JSX, or raw grid structures.
- Introduce a real backend server in this change.
- Finalize mobile behavior beyond defining minimum degradation rules.

## Decisions

### 1. The frontend shell SHALL migrate to UmiJS

The application SHALL be implemented as a `UmiJS` app rather than a plain Vite-only SPA shell.

The rewrite SHALL use UmiJS for:

- route registration
- top-level layout shell
- app-level providers and model injection
- future middle-platform extensibility

The current agent, store, IndexedDB, and workspace protocol layers MAY be adapted into the UmiJS app, but the shell ownership moves to UmiJS.

Alternatives considered:

- Keep Vite and only restyle components: rejected because it does not lock in the middle-platform structure the user wants to present.
- Migrate to Next.js: rejected because `UmiJS` is the explicitly requested enterprise frontend framework.

### 2. The page layout SHALL be a fixed three-zone desktop shell

The default desktop route SHALL use this structure:

- `global-nav` on the left
- `assistant-panel` in the center
- `workspace-canvas` on the right

The three zones have fixed ownership:

- `global-nav`
  - product logo
  - route shortcuts
  - active section highlighting
  - settings/secondary actions
- `assistant-panel`
  - conversation header
  - message stream
  - prompts
  - approval cards
  - trace / reasoning / tool status
  - input sender
- `workspace-canvas`
  - workspace header chrome
  - view mode switcher
  - filter/actions row
  - scrollable schema-driven content

The assistant panel SHALL remain visible even when the workspace canvas is collapsed.

### 3. Canvas visibility and lifecycle SHALL be deterministic

The right workspace canvas SHALL have exactly three UI states:

- `hidden`
  - no canvas is visible
- `open`
  - full workspace canvas visible
- `collapsed`
  - thin restore rail or icon strip visible

Canvas transition rules are fixed:

- on first workspace-producing query, the canvas auto-opens
- on chat-only turns, the current canvas state remains unchanged
- on cross-domain workspace creation, the target workspace becomes active and the canvas auto-opens
- when the user manually collapses the canvas, future workspace patches SHALL update the hidden canvas state in memory but SHALL NOT force visual reopening
- when the user manually closes the canvas to `hidden`, same-domain follow-up patches SHALL NOT force visual reopening
- when the user manually closes the canvas to `hidden`, a later cross-domain workspace creation SHALL auto-open the canvas because it represents a new active business context
- when the user manually expands the canvas, the latest active workspace is rendered immediately
- when the user explicitly closes to `hidden`, the latest active workspace remains persisted and can be reopened from the restore control

This prevents guessing whether every workspace-producing turn should steal focus back from the chat.

### 4. The workspace canvas SHALL include a chrome layer above schema content

The canvas SHALL not render raw widgets directly at the page edge. It SHALL include a chrome frame with:

- workspace title
- optional subtitle or business context
- active domain badge
- active conversation/workspace indicator
- view mode switcher
- filter/action row
- collapse action
- optional "replay" or "trace" entry point

The chrome layer is system-owned. The model or workspace schema MUST NOT control its placement or styling.

### 5. View mode availability SHALL be domain-driven, not free-form

The canvas SHALL support a `view mode` concept, but view availability is decided by the system per domain/template.

Required view modes for the redesign:

- `dashboard`
- `table`
- `gantt`
- `kanban`
- `tree`

The model MUST NOT invent new view modes.

Domain rules are fixed for the first implementation:

- `bug_dashboard`
  - allowed views: `table`, `kanban`
- `revenue_dashboard`
  - allowed views: `dashboard`, `table`
- `knowledge_brief`
  - allowed views: `dashboard`

If a view is unavailable for the active workspace, the switcher SHALL disable or omit it rather than attempting a generated fallback.

### 6. Schema still decides semantics, but the canvas decides composition

This change preserves the existing GenUI rule:

- AI decides `what` business object or widget should be shown
- system decides `where` and `how` it is composed inside the canvas

The schema contract remains business-semantic. Examples:

- `risk_metric_cards`
- `delay_requirements_table`
- `related_projects_table`
- `revenue_trend_chart`

The canvas template engine SHALL map those widgets into regions such as:

- `hero-summary`
- `primary-data-view`
- `secondary-insights`
- `recommended-actions`
- `activity-trace`

The model SHALL NOT emit free-form rows/columns/CSS.

### 7. The chat panel and canvas SHALL be loosely coupled but state-linked

The assistant panel and canvas share conversation scope but have separate UI state ownership.

Shared scope:

- active conversation
- active workspace session
- pending approval
- traces
- anchors

Canvas-local UI state:

- `open | collapsed | hidden`
- selected view mode
- local filter drawer visibility
- local scroll position

Chat-local UI state:

- draft input
- prompt suggestions
- message stream scroll position

This prevents the chat panel from becoming the de facto owner of all frontend state.

### 8. UmiJS module decomposition and dependencies are fixed

The frontend rewrite SHALL be organized into these primary modules:

- `umi-app-shell`
  - route registration, root providers, layout shell
- `global-navigation`
  - left app rail and section switching
- `assistant-panel`
  - chat header, message list, prompts, sender, approval card, trace list
- `canvas-shell`
  - right pane visibility state, header chrome, collapse/expand behavior
- `canvas-view-runtime`
  - view mode switching and template-to-region mapping
- `widget-registry`
  - widget schema to React components
- `conversation-state`
  - active conversation, messages, pending approvals
- `workspace-state`
  - active workspace, persisted workspaces, patches, canvas-local workspace bindings
- `agent-orchestrator`
  - intents, plan steps, write approvals, workspace commands
- `tool-registry`
  - repository-backed tool execution
- `repositories`
  - IndexedDB data access

Dependency rules are fixed:

- `umi-app-shell` MAY depend on `global-navigation`, `assistant-panel`, `canvas-shell`, and state providers only
- `global-navigation` MUST NOT depend on repositories or orchestrator internals
- `assistant-panel` MUST NOT render business widgets directly
- `canvas-shell` MAY depend on `canvas-view-runtime` and `workspace-state`, but MUST NOT call repositories directly
- `canvas-view-runtime` MAY depend on `widget-registry` and `workspace-state`, but MUST NOT depend on orchestrator internals
- `widget-registry` MUST receive resolved widget props and MUST NOT query repositories directly
- `agent-orchestrator` MAY depend on `tool-registry` but MUST NOT depend on `UmiJS` view modules
- `repositories` MUST remain UI-agnostic

### 9. Route structure is fixed before implementation

The UmiJS app SHALL define this minimum route structure:

- `/`
  - redirects to `/ai/workspace`
- `/ai/workspace`
  - main three-zone AI workspace shell
- `/ai/workspace/:conversationId`
  - same shell scoped to a conversation

The first implementation SHALL NOT create separate route pages per workspace domain. Domain switching happens inside the right canvas.

### 10. Responsive behavior SHALL degrade predictably

Desktop is the primary target, but minimum responsive rules are fixed:

- below desktop width, `global-nav` MAY compress to icons
- below tablet width, the `workspace-canvas` SHALL default to `hidden`
- below tablet width, a user MAY open the canvas as an overlay drawer
- mobile is non-goal for full parity, but the app MUST remain readable and non-broken

### 11. Critical path and parallelization are fixed

Implementation order:

1. freeze UmiJS app architecture, routes, and pane state contracts
2. scaffold UmiJS shell and migrate providers/state mounting
3. implement `global-navigation` and `assistant-panel` shell surfaces
4. implement `canvas-shell` visibility state and chrome
5. adapt existing workspace runtime into `canvas-view-runtime`
6. migrate widgets and view mode switchers
7. wire orchestration state into the UmiJS shell
8. add unit/integration tests
9. add Playwright journeys

Parallelization rules:

- after step 1, `assistant-panel` and `global-navigation` MAY proceed in parallel
- after step 2, `canvas-shell` and route-level app wiring MAY proceed in parallel
- after step 4, widget migration and view-mode controls MAY proceed in parallel
- Playwright work MUST NOT start until stable test ids and deterministic canvas state transitions exist

Critical path:

`UmiJS shell contract -> route/layout scaffold -> pane state -> canvas shell -> runtime migration -> UI wiring -> tests -> Playwright`

### 12. Verification strategy SHALL explicitly include Playwright

Verification layers are fixed:

- `logic-unit`
  - canvas visibility reducer
  - view mode availability resolution
  - workspace auto-open policy
  - conversation-to-route resolution
- `component-unit`
  - left navigation
  - assistant panel
  - pending approval card
  - canvas header chrome
  - canvas collapse rail
  - view mode switcher
- `integration`
  - workspace-producing turn auto-opens canvas
  - chat-only turn does not force canvas open
  - collapsed canvas still receives workspace patch state
  - conversation route switch changes chat and workspace scope
  - domain-specific view switcher only exposes allowed modes
- `playwright-e2e`
  - open AI workspace route and verify three-zone shell
  - submit bug query and verify right canvas auto-opens with table view
  - collapse canvas and verify chat remains usable
  - trigger follow-up patch while canvas is collapsed and verify reopened canvas shows patched state
  - complete approval flow and verify workspace patch appears in active canvas
  - switch conversation and verify canvas content isolation

## Risks / Trade-offs

- [Large framework migration may destabilize working demo] -> Mitigation: preserve orchestrator, repository, and protocol layers; rewrite shell in phases.
- [Canvas state can become inconsistent with workspace state] -> Mitigation: separate canvas visibility state from workspace persistence and define fixed transitions.
- [Too many view modes can create fake completeness] -> Mitigation: hard-code allowed view modes per domain and allow disabled states.
- [UmiJS migration may cause routing complexity] -> Mitigation: keep route structure minimal in phase one and avoid per-domain pages.

## Migration Plan

1. Create the new UmiJS shell and route layout while keeping current data/orchestration contracts.
2. Move chat rendering into the `assistant-panel`.
3. Move right workspace rendering into the `canvas-shell`.
4. Add visibility state and view switcher behavior.
5. Migrate tests to the new structure.
6. Add Playwright journey coverage.

Rollback strategy:

- If UmiJS migration blocks too much progress, preserve the existing orchestration/runtime modules and rehost only the shell first.
- If multi-view mode support proves too large, keep the contract but ship disabled secondary views behind explicit `coming soon` states rather than inventing behavior.

## Open Questions

None for this phase. Framework choice, shell structure, canvas lifecycle, route structure, view mode ownership, and test layers are fixed by this design.
