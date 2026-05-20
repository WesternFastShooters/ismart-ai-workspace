# Proposal: Introduce a Play-Activated, Topic-Scoped AI Workbench

The current OpenSpec still describes a shell that behaves like a permanently available three-zone page with an always-owned workspace canvas. That no longer matches the intended `ismart` interaction model.

The new target experience is:

- before any renderable AI result is played, the page is effectively `chat-first`
- the chat area is visually centered
- a collapsible conversation history rail lives on the left
- the right workbench does not render at all until the assistant has returned a renderable schema and the user explicitly clicks a `play` action on that assistant message
- once the workbench is open, follow-up results update it according to topic continuity:
  - same topic: incrementally patch or append slices
  - different topic: replace the visible workbench composition
- the workbench is slice-based rather than tab-based; it only renders the components relevant to the current topic
- each rendered slice is an interactive workbench block with selection, drag, resize, configure, duplicate, and delete affordances

This change keeps the existing `agent + IndexedDB + schema-driven runtime` direction, but replaces the old shell contract with a stricter playback-and-workbench model that is closer to ChatGPT canvas plus enterprise middle-platform components.

## Why

- The current spec would make downstream coding guess whether the workbench should be visible before any schema exists. The answer must be `no`.
- The interview/demo story is stronger if the product shows a deliberate AI interaction model instead of a generic dashboard shell.
- Topic continuity and incremental slice updates are core to the value proposition. They need explicit rules before UI work starts.
- Block-level interaction rules must be defined before implementing draggable, configurable enterprise slices.
- `Formily` needs to be part of the sanctioned rendering stack for schema-driven forms instead of being added ad hoc later.

## What Changes

- Replace the old always-present right canvas assumption with a `play-activated workbench` contract.
- Replace the fixed three-zone shell requirement with:
  - collapsible conversation history rail
  - centered chat stage when no workbench is active
  - docked chat plus right workbench only after activation
- Define the assistant-message `play` activation flow.
- Define topic scoping and replacement rules for workbench slices.
- Define the supported slice families:
  - editable list table
  - tree list
  - gantt
  - kanban
  - report/chart
  - Formily form
  - workflow panel
  - approval flow
- Define block-shell interactions and grid-layout constraints.
- Define the module architecture, dependency graph, implementation critical path, and required automated tests for this new model.

## Scope

This change affects:

- `UmiJS page shell behavior`
- `chat/workbench activation flow`
- `assistant turn render contract`
- `topic-scoped schema orchestration`
- `slice runtime and block container behavior`
- `Formily integration rules`
- `frontend verification scope`

This change does not affect:

- the approval requirement for write actions
- IndexedDB as the persistence mechanism for the demo
- the business domains already present in the demo direction
- the rule that the model operates inside a controlled schema whitelist rather than arbitrary JSX

## New / Updated Capabilities

- `umi-shell-and-navigation`: The app SHALL use a history-rail plus chat-stage shell rather than an always-open analytics canvas shell.
- `chat-canvas-workspace`: The UI SHALL keep the chat centered until a renderable assistant turn is explicitly played, then animate into a docked chat plus right workbench layout.
- `agent-workspace-orchestration`: The orchestration result SHALL distinguish chat-only turns, staged renderable turns, and immediate same-topic workbench updates.
- `schema-topic-workbench`: The workbench SHALL render topic-scoped slice compositions and update them by append/patch/replace rules.
- `workbench-block-interactions`: Every rendered slice SHALL live inside a selectable, configurable, draggable, resizable block container.
- `formily-behavior-components`: Schema-driven forms SHALL be rendered through Formily and behavioral enterprise slices SHALL stay system-owned.
- `frontend-verification-for-redesign`: Unit, integration, and Playwright coverage SHALL be expanded to cover playback activation, topic replacement, and block interactions.
