## 1. Archive and Baseline

- [ ] 1.1 Confirm the previous play-activated workbench change is archived and the main specs reflect the current implemented behavior
- [ ] 1.2 Freeze the rule that `AI工作台` is temporary while `我的工作台` is persistent
- [ ] 1.3 Freeze stable test ids for save action, personal workbench tab strip, mode switch, and personal block containers

## 2. Shell and Navigation

- [ ] 2.1 Update the Umi shell to expose exactly two global destinations: `AI助手` and `我的工作台`
- [ ] 2.2 Add a dedicated personal workbench shell view under the selected navigation destination
- [ ] 2.3 Preserve conversation state when switching away from and back to `AI助手`

## 3. AI Workbench Temporary Surface

- [ ] 3.1 Add `保存到我的工作台` beside `收起工作台` in the AI workbench header
- [ ] 3.2 Disable block drag handles in the AI workbench
- [ ] 3.3 Disable block resize handles in the AI workbench
- [ ] 3.4 Remove any AI-workbench-only persistence paths that write layout changes from direct manipulation
- [ ] 3.5 Keep allowed internal slice interactions working inside the temporary surface

## 4. Personal Workbench Persistence

- [ ] 4.1 Add IndexedDB persistence for saved personal workbench snapshots
- [ ] 4.2 Implement exact-copy snapshot creation from the visible AI workbench composition
- [ ] 4.3 Generate deterministic tab titles for saved snapshots
- [ ] 4.4 Persist the active personal tab and its latest updated timestamp

## 5. My Workbench UI

- [ ] 5.1 Build the personal workbench shell using `Ant Design Tabs`
- [ ] 5.2 Make the tab strip horizontally scrollable when tabs overflow one row
- [ ] 5.3 Render the copied block composition below the tab strip
- [ ] 5.4 Add the `编辑 / 预览` switch at the top-left of the personal workbench
- [ ] 5.5 Persist mode changes so switching from edit back to preview preserves the edited result

## 6. Surface-Scoped Block Editing

- [ ] 6.1 Refactor the block shell so affordances depend on surface type and mode
- [ ] 6.2 Enable drag, resize, duplicate, delete, and configure only in `我的工作台` edit mode
- [ ] 6.3 Disable drag and resize in `我的工作台` preview mode
- [ ] 6.4 Keep AI workbench blocks non-authoring even when selected

## 7. Verification

- [ ] 7.1 Add unit tests for snapshot copy transform, mode reducer, and affordance policy
- [ ] 7.2 Add integration tests for:
  - save action creating a personal snapshot
  - switching to 我的工作台 and seeing the copied tab
  - toggling edit to preview while preserving edited layout
- [ ] 7.3 Rewrite or update Playwright journeys for:
  - AI workbench save-to-my-workbench flow
  - AI workbench blocks showing no drag or resize affordances before save
  - switching to 我的工作台 and seeing the copied blocks one-to-one
  - personal tab strip rendering and horizontal overflow behavior when multiple snapshots exist
  - active tab switching between two saved snapshots with different block compositions
  - edit mode enabling drag/resize only in 我的工作台
  - preview mode disabling drag/resize while keeping the edited layout visible
  - returning from 我的工作台 to AI助手 without losing the active conversation or temporary workbench state
