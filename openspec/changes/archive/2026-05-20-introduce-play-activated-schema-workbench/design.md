## Context

The previous shell redesign hardened `UmiJS`, route ownership, and a right-side canvas concept, but it still assumed that a workspace surface existed as part of the default page shell. That is now the wrong mental model.

The intended product direction is:

- users enter a chat-first experience
- if the assistant only answers with text, the UI stays chat-first
- if the assistant returns a renderable schema, the message exposes a `play` action
- the workbench only appears after that explicit activation
- once the user is in workbench mode, follow-ups can incrementally update the current topic or replace the whole topic when the conversation shifts

This means the system needs a stricter split between:

- `assistant reply generation`
- `render proposal staging`
- `workbench activation`
- `topic-scoped slice updates`

It also means the old assumption of generic view tabs, placeholder dashboards, or pre-rendered analytics surfaces must be removed.

## Goals / Non-Goals

**Goals**

- Keep the default entry state chat-first and visually centered.
- Introduce an explicit playback model for renderable assistant turns.
- Define exactly when workbench updates are staged versus immediately applied.
- Define topic identity, same-topic reuse, and cross-topic replacement rules.
- Define a constrained slice runtime built from enterprise components rather than arbitrary layouts.
- Define reusable block-shell interactions for configure, duplicate, delete, drag, and resize.
- Bake `Formily` into the approved form-rendering path.
- Define module boundaries, implementation order, and test responsibilities so later coding does not guess.

**Non-Goals**

- Allow the model to generate raw React layouts, CSS, or view tabs.
- Keep a generic placeholder workbench visible before the user activates any renderable result.
- Add every PMO domain in this change. The workbench runtime must be extensible, but the first implementation can ship with a smaller domain set.
- Solve full mobile parity. Desktop-first remains the target.

## Hard Decisions

### 1. Shell layout is conversation-first, not dashboard-first

The desktop page SHALL be composed from three logical pieces:

- `conversation-history-rail`
- `chat-stage`
- `ai-workbench`

However, `ai-workbench` is conditional rather than permanent.

Required visual rules:

- Initial load with no active render result:
  - history rail visible or collapsible on the left
  - chat stage centered in the remaining content area
  - no right workbench DOM, no empty dashboard, no generic tabs
- Active workbench:
  - chat stage narrows and docks to the left content column
  - ai workbench appears on the right
  - the transition uses a smooth horizontal motion; it MUST NOT snap instantly
- Hidden-after-open:
  - user can hide the workbench
  - chat returns to the centered mode
  - future renderable turns remain staged until explicitly played again

The old assumption of a system-owned right canvas chrome on every load is rejected.

### 2. Interaction stages are explicit

The shell SHALL distinguish four UI stages:

- `chat_idle`
  - no active workbench
  - no staged render proposal
  - chat centered
- `chat_staged`
  - no visible workbench
  - the latest assistant turn contains a render proposal that can be activated with `play`
  - chat remains centered
- `workbench_open`
  - active workbench visible
  - chat docked left
- `workbench_hidden`
  - an active workbench state exists in memory, but it is not visible because the user hid it
  - chat centered
  - new renderable turns do not auto-open; they create fresh staged play opportunities

There is no separate generic collapsed rail requirement in this change. A restore affordance MAY exist in the chat header or turn actions, but the primary state model is `visible` versus `hidden`.

### 3. Assistant turns carry a render contract

The agent result SHALL distinguish between text-only and renderable turns.

Minimum orchestration output shape:

```ts
type TurnRenderContract = {
  hasRenderableSchema: boolean;
  topicKey?: string;
  topicDomain?: string;
  workspaceOp?: 'replace_topic' | 'append_slice' | 'patch_slice' | 'remove_slice';
  activationMode?: 'manual_play' | 'immediate_apply';
  slices?: WorkbenchSliceSchema[];
};
```

Rules:

- If `hasRenderableSchema` is `false`, the assistant message shows normal actions only.
- If `hasRenderableSchema` is `true` and the shell is in `chat_idle`, `chat_staged`, or `workbench_hidden`, the message SHALL expose a `play` action and `activationMode` SHALL be `manual_play`.
- If `hasRenderableSchema` is `true` and the workbench is already open, the render update SHALL apply immediately and `activationMode` SHALL be `immediate_apply`.
- Manual play activates the exact render contract carried by that assistant turn; the runtime MUST NOT regenerate schema at click time.
- If multiple staged assistant turns exist while the workbench is hidden, clicking `play` on any one of them SHALL activate that exact turn's render contract rather than silently substituting the latest staged turn.

This keeps the render action deterministic and replayable.

### 4. Topic continuity decides patch versus replacement

Every renderable workbench state SHALL be bound to a normalized `topicKey`.

For the first implementation, `topicKey` SHALL be derived from:

- `domain`
- `primary entity set`
- `user goal`

Examples:

- `requirements.pool.active`
- `project.dashboard.overview`
- `revenue.wallet-tech.summary`

Rules:

- Same-topic follow-up:
  - preserve current topic workbench
  - allow `append_slice`, `patch_slice`, and `remove_slice`
- Cross-topic follow-up:
  - replace the visible composition with a new topic composition
  - previous topic state remains persisted in conversation history, but not visible
- If the workbench is hidden:
  - same-topic or cross-topic renderable results are staged behind `play`
  - they do not auto-open

Canonical examples:

- `展示需求池`
  - reply is brief
  - after `play`, workbench opens with one requirement-pool list slice
- `需求池多增加审批人`
  - same topic
  - patch the existing list slice
- `我需要创建一个需求`
  - same topic
  - append a Formily form slice below the requirement list
- `项目大盘现在怎么样`
  - cross topic
  - replace the requirement topic with project-dashboard slices
- `多添加一个组件在 ai 工作台中，也是需求池但是要以甘特图形式呈现`
  - same topic
  - append a gantt slice below the existing requirement list

### 5. The workbench is slice-based, not tab-based

The workbench SHALL be an ordered slice composition.

It SHALL NOT:

- auto-generate `dashboard / table / gantt / kanban` tabs by default
- expose generic alternative views just because a domain could theoretically support them
- render placeholder components unrelated to the active topic

Instead, the runtime SHALL render only the slices explicitly carried by the active render contract.

Supported first-class slice families:

- `editable_table`
- `tree_table`
- `gantt`
- `kanban`
- `report`
- `form`
- `workflow`
- `approval_flow`

`report` covers AntV charts and report cards. The runtime MAY break that into smaller internal widgets, but the schema family stays controlled.

### 6. Layout is grid-constrained and system-owned

The workbench layout SHALL use a system-owned grid runtime. The model can request a slice family and optional layout role, but it cannot choose arbitrary coordinates.

Approved layout roles:

- `block`
  - full-width row by default
- `inline-block`
  - half-width capable
  - placed into the next available grid slot

Default placement rules:

- `editable_table`, `tree_table`, `gantt`, `workflow`, `approval_flow`, and large `form` slices default to `block`
- `report` slices MAY default to `inline-block`
- `kanban` MAY use `block` by default and become resizable later

The first implementation SHALL use a 12-column grid model:

- `block` defaults to span 12
- `inline-block` defaults to span 6
- user resize can override the stored span, but only within allowed bounds

This keeps layout deterministic while still allowing manual refinement.

### 7. Every rendered slice lives inside a block shell

The workbench SHALL wrap each slice in a `WorkbenchBlockShell`.

Block shell states:

- `default`
- `hovered`
- `selected`
- `configuring`
- `dragging`
- `resizing`

Required affordances:

- hover:
  - top-right settings icon appears
  - top-center drag handle appears
- click/select:
  - resize handles appear
- settings menu actions:
  - `配置`
  - `复制`
  - `删除`

Action semantics:

- `配置`
  - opens a configuration drawer on the right edge of the workbench area
  - the drawer pushes the workbench content left; it MUST NOT full-screen overlay the whole app
- `复制`
  - duplicates the selected slice with a new slice id inside the same topic composition
- `删除`
  - removes the selected slice from the active topic composition only

Drag behavior:

- drag moves the selected block within the current topic composition
- reordering persists to the workbench layout state for that topic

Resize behavior:

- resize changes the block span in the grid model
- the runtime clamps span values to allowed bounds per slice family

### 8. Form rendering is owned by Formily

All schema-driven forms SHALL render through a `Formily` adapter layer.

Rules:

- LLM schema chooses approved form fields and business intent; it does not emit raw HTML inputs
- the Formily adapter maps approved field schemas onto `Ant Design` form widgets
- write flows still obey approval gating before mutation execution
- forms can be appended as slices in the active topic, especially for create/edit flows

Examples:

- `我需要创建一个需求`
  - appends a requirement create form under the current requirement topic
- `帮我创建 bug 工单并指派给 xxx`
  - assistant produces a write proposal
  - after approval, mutation executes
  - if a visible bug topic is active and open, the bug list slice patches immediately
  - if no visible workbench is open, the resulting render stays staged behind play

### 9. Module boundaries are fixed

The implementation SHALL be decomposed into these modules:

- `shell-layout`
  - page composition
  - centered-vs-docked stage transitions
- `conversation-history`
  - history list
  - expand/collapse behavior
  - conversation switching
- `chat-stage`
  - message stream
  - sender
  - assistant turn actions
- `turn-render-adapter`
  - maps orchestration output into `playable` versus `immediate` render contracts
- `workbench-runtime`
  - active topic composition
  - slice operations
  - hidden/open state
- `topic-router`
  - same-topic versus cross-topic classification
- `slice-registry`
  - renders whitelisted slice families
- `block-shell`
  - selection, drag, resize, menu, drawer push
- `formily-adapter`
  - form schema mapping
- `repositories`
  - IndexedDB access
- `agent-orchestrator`
  - plan steps
  - tool calls
  - approval gating
  - render contract emission

Dependency rules:

- `shell-layout` depends on `conversation-history`, `chat-stage`, and `workbench-runtime`, but not directly on repositories
- `chat-stage` depends on `turn-render-adapter`, but not on `slice-registry`
- `workbench-runtime` depends on `topic-router`, `slice-registry`, and `block-shell`
- `block-shell` is presentation-only and MUST NOT call repositories or orchestration logic
- `formily-adapter` can depend on approved field metadata but MUST NOT bypass approval policy
- `agent-orchestrator` depends on repositories and tools, but not on Umi view modules

### 10. The implementation critical path is explicit

These modules are on the critical path and must be built in order:

1. `turn-render contract + topic routing`
2. `shell stage store`
3. `chat-stage play action and centered/docked transitions`
4. `workbench-runtime with slice operations`
5. `slice registry for first supported families`
6. `block shell selection/configure/delete`
7. `drag/resize persistence`
8. `Formily adapter and behavioral slices`
9. `integration and Playwright verification`

Parallelizable work after the contract is frozen:

- `conversation-history` can be implemented in parallel with `slice-registry`
- `report`, `kanban`, and `gantt` renderers can be developed in parallel once the slice schema is fixed
- tests for pure reducers/state machines can be written in parallel with presentational component work

### 11. Test strategy is part of the architecture

Required unit coverage:

- topic classification
- render activation policy
- shell stage transitions
- slice operation reducer
- block shell menu action reducer
- grid span clamping
- Formily schema normalization

Required integration coverage:

- hidden chat receives renderable turn and shows play
- play mounts workbench and animates chat docking
- same-topic follow-up patches active workbench
- cross-topic follow-up replaces current workbench
- hiding the workbench suppresses auto-open and returns chat to centered layout
- configuring a slice opens a drawer and compresses the workbench layout

Required Playwright journeys:

- initial route shows centered chat and no workbench
- renderable requirement-pool turn shows a play action but no workbench before click
- play opens requirement table workbench
- same-topic follow-up adds approver column
- same-topic create request appends Formily form
- cross-topic project dashboard request replaces requirement slices
- add-a-gantt follow-up appends a gantt slice below the list
- block hover shows settings and drag handle
- configure action opens drawer and shifts workbench left
- delete action removes only the targeted slice

## Open Questions Closed By This Change

The following ambiguous areas are intentionally closed:

- `Should the workbench render before any schema exists?`
  - No.
- `Should renderable turns auto-open the workbench from the default hidden state?`
  - No. User must click `play`.
- `Should the UI show generic alternative tabs such as gantt or kanban when only a list slice was requested?`
  - No.
- `Should same-topic follow-ups preserve the current topic composition?`
  - Yes, unless the operation explicitly replaces that topic.
- `Should cross-topic turns keep unrelated slices visible?`
  - No.
- `Should forms be hand-built ad hoc?`
  - No. They go through Formily.
