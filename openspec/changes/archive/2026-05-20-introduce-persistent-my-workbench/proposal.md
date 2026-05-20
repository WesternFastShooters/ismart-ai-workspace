# Proposal: Separate Temporary AI Workbench from Persistent My Workbench

The current implementation still lets the right-side `AI workbench` behave like an editable canvas. That no longer matches the intended product model.

The new target experience is:

- `AI助手` remains a chat-first route with a temporary `AI workbench`
- the `AI workbench` only shows the current played result and topic follow-ups
- the `AI workbench` does not allow block-level drag or resize
- the `AI workbench` header adds a `保存到我的工作台` action next to `收起工作台`
- clicking `保存到我的工作台` copies the currently visible block composition one-to-one into a persistent personal workspace
- `我的工作台` becomes a separate shell mode reachable from the left global navigation
- `我的工作台` uses tabbed persistent copies, with a tab row at the top and the copied blocks rendered below
- `我的工作台` exposes an `编辑 / 预览` switch; layout edits happen only in edit mode and are preserved when switching back to preview

This change intentionally separates:

- `AI workbench = temporary, topic-scoped, playback-driven, display-first`
- `我的工作台 = persistent, user-owned, tabbed, editable`

## Why

- The current drag and resize affordances make the AI workbench feel like a permanent authoring surface, which conflicts with the intended temporary preview role.
- The demo story is stronger if the user can explicitly save AI-generated layouts into a persistent personal workspace.
- A tabbed personal workspace gives a clearer “browser-like” mental model for saved workbench copies.
- The edit/preview split keeps AI output deterministic while still allowing the interview demo to show user-owned refinement after saving.

## What Changes

- Remove block-level drag and resize affordances from the `AI workbench`.
- Add `保存到我的工作台` in the `AI workbench` header.
- Introduce a persistent `我的工作台` surface with:
  - tabbed saved workbench copies
  - scrollable tab strip when tabs overflow one row
  - copied block composition rendered beneath the tabs
  - `编辑 / 预览` mode switch
- Persist saved workbench copies and user edits in IndexedDB.
- Update shell navigation so the left global nav exposes `AI助手` and `我的工作台`.
- Redefine block-level editing so it is allowed only in `我的工作台` edit mode.

## Scope

This change affects:

- `AI workbench header actions`
- `temporary versus persistent workspace ownership`
- `global shell navigation`
- `personal workbench persistence model`
- `block editability rules`
- `verification scope for save/copy/edit flows`

This change does not affect:

- approval gating for write actions
- topic continuity rules for the temporary AI workbench
- IndexedDB as the local persistence mechanism
- schema whitelist and controlled slice families

## New / Updated Capabilities

- `chat-canvas-workspace`: The AI workbench SHALL remain temporary and expose a save-to-personal-workbench action.
- `workbench-block-interactions`: Block drag and resize SHALL be disabled in the AI workbench and allowed only in the personal workbench edit mode.
- `umi-shell-and-navigation`: The shell SHALL expose two top-level destinations: `AI助手` and `我的工作台`.
- `my-workbench-persistence`: The system SHALL persist saved workbench copies as tabbed personal workspace snapshots with edit/preview mode.
- `frontend-verification-for-redesign`: The verification plan SHALL cover save-to-personal-workbench flows, tab persistence, and edit/preview behavior.
