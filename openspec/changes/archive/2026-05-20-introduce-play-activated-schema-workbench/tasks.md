## 1. Contracts and State Foundation

- [ ] 1.1 Freeze the `TurnRenderContract` shape, including `hasRenderableSchema`, `topicKey`, `workspaceOp`, `activationMode`, and slice payload rules
- [ ] 1.2 Freeze topic classification rules for same-topic reuse versus cross-topic replacement
- [ ] 1.3 Freeze shell stage state with `chat_idle`, `chat_staged`, `workbench_open`, and `workbench_hidden`
- [ ] 1.4 Define stable test ids for history rail, centered chat stage, play action, workbench root, block shell, config drawer, and per-slice containers

## 2. Umi Shell and Conversation Stage

- [ ] 2.1 Refactor the Umi route shell to use a collapsible conversation-history rail instead of a permanent enterprise analytics left rail
- [ ] 2.2 Implement centered chat layout when no workbench is visible
- [ ] 2.3 Implement docked chat plus right workbench layout with smooth horizontal transition after play activation
- [ ] 2.4 Implement hide/restore behavior so closing the workbench returns the chat stage to centered mode without losing persisted topic state

## 3. Agent-to-Workbench Playback

- [ ] 3.1 Update the agent/orchestration layer so assistant turns can emit staged render contracts instead of forcing immediate workbench mounting
- [ ] 3.2 Show a `play` action only on assistant turns that carry a valid staged render contract while the workbench is not open
- [ ] 3.3 Apply render contracts immediately only when the workbench is already open
- [ ] 3.4 Persist render proposals and replayable workbench events so a played turn mounts exactly the schema that was returned

## 4. Topic-Scoped Workbench Runtime

- [ ] 4.1 Implement a topic-scoped workbench store keyed by normalized `topicKey`
- [ ] 4.2 Implement controlled slice operations: `replace_topic`, `append_slice`, `patch_slice`, and `remove_slice`
- [ ] 4.3 Enforce the rule that same-topic follow-ups patch or append, while cross-topic follow-ups replace the visible composition
- [ ] 4.4 Remove generic default view tabs and placeholder dashboards from the runtime

## 5. Slice Registry and Enterprise Components

- [ ] 5.1 Implement slice registry entries for `editable_table` and `tree_table` using `Ant Design Table`
- [ ] 5.2 Integrate the gantt renderer from `/Users/mingrui/Project/gantt-reference`
- [ ] 5.3 Implement `kanban` and `report` slices using the approved Ant Design / AntV stack
- [ ] 5.4 Implement `workflow` and `approval_flow` slice scaffolds with system-owned behaviors
- [ ] 5.5 Integrate `Formily` for schema-driven `form` slices

## 6. Block Shell and Layout Runtime

- [ ] 6.1 Wrap every slice in a `WorkbenchBlockShell`
- [ ] 6.2 Implement hover affordances: top-right settings icon and top-center drag handle
- [ ] 6.3 Implement selection affordance with resize handles
- [ ] 6.4 Implement settings menu actions: `配置`, `复制`, `删除`
- [ ] 6.5 Implement right-side configuration drawer that pushes the workbench content left instead of full-screen overlaying the app
- [ ] 6.6 Implement 12-column grid persistence with default `block=12` and `inline-block=6`
- [ ] 6.7 Implement drag reorder and bounded resize persistence per topic composition

## 7. Verification

- [ ] 7.1 Add logic-unit tests for topic routing, activation policy, shell stage transitions, slice reducers, grid span clamping, and Formily schema normalization
- [ ] 7.2 Add component or integration tests for centered chat, staged play action visibility, docked chat transition class/state, block hover states, and config drawer push behavior
- [ ] 7.3 Add integration tests for:
  - renderable turn remains hidden until play
  - same-topic approver-column patch
  - same-topic create-form append
  - cross-topic requirement-to-project replacement
  - hidden workbench suppressing auto-open
- [ ] 7.4 Add Playwright journeys for:
  - initial centered chat with no workbench
  - play-activated requirement pool table
  - append gantt slice below requirement list
  - configure drawer opening from a block
  - delete one block without deleting the whole topic
- [ ] 7.5 Keep the final test inventory traceable to specific OpenSpec requirements in this change

## 8. Delivery Order and Parallelism

- [ ] 8.1 Complete sections 1 through 4 before starting broad visual polish; they are the critical path
- [ ] 8.2 Allow section 5 component implementations to proceed in parallel once the slice contract is frozen
- [ ] 8.3 Allow section 7 unit tests to proceed in parallel with sections 5 and 6 after reducers and test ids are frozen
- [ ] 8.4 Do not start broad e2e authoring until the shell stage transitions and slice operations are deterministic
