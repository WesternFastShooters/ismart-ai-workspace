## Context

The product now needs two clearly separated workspace concepts:

- `AI workbench`
  - temporary
  - driven by assistant render contracts
  - topic-scoped
  - display-first
- `我的工作台`
  - persistent
  - user-owned
  - organized as saved tabs
  - editable only when explicitly switched into edit mode

The existing block shell implementation mixes these concerns by exposing drag and resize directly on the AI workbench. This change removes that ambiguity.

## Goals / Non-Goals

**Goals**

- Make the AI workbench clearly temporary and non-authoring.
- Let the user save the current visible AI composition as a persistent personal workbench copy.
- Define a separate personal workspace view with tabbed copies and edit/preview mode.
- Preserve copied layouts and later user edits in IndexedDB.
- Define which interactions belong to AI preview versus personal editing.
- Make downstream implementation deterministic by fixing module boundaries, persistence shape, and tests.

**Non-Goals**

- Allow the user to directly author layout inside the AI workbench.
- Merge AI temporary state and personal persistent state into one shared object.
- Introduce cloud sync or multi-user sharing for `我的工作台`.
- Replace the current topic-router or playback model.

## Hard Decisions

### 1. AI workbench is temporary and non-authoring

The right-side `AI workbench` SHALL be treated as a temporary playback surface.

Block-level authoring affordances are removed from this surface:

- no drag handle
- no resize handles
- no block-level reorder
- no block-level span persistence from direct manipulation

Allowed interactions remain:

- internal business interactions inside a slice
  - form input
  - approval actions
  - scroll
  - table selection if the slice supports it
- workspace-level actions
  - `保存到我的工作台`
  - `收起工作台`

This means “interactive slice” and “editable container” are intentionally separated.

### 2. Save copies the exact visible composition

Clicking `保存到我的工作台` SHALL copy the exact currently visible AI workbench composition.

Copied fields include:

- topic metadata
- ordered block list
- each block schema
- current layout values
- title and source metadata

The save operation SHALL NOT regenerate schema through the model at click time.

If no workbench is currently visible, the save action SHALL be unavailable.

### 3. My workbench is a separate top-level destination

The left global navigation SHALL expose exactly two destinations:

- `AI助手`
- `我的工作台`

`我的工作台` SHALL be a distinct shell mode rather than an overlay inside the AI workbench route.

This prevents temporary playback state from being confused with personal persistent state.

### 4. My workbench uses browser-like tabs

Saved workbench copies SHALL appear as top-level tabs in `我的工作台`.

Rules:

- each save creates a new tab
- the tab title defaults to the copied workbench title plus a timestamp or ordinal suffix when needed for uniqueness
- tabs are horizontally scrollable when they overflow the available width
- the selected tab controls the visible block composition below the tab bar

This tab strip SHALL use `Ant Design Tabs` rather than a custom tab implementation.

### 5. Edit and preview are explicit modes

`我的工作台` SHALL expose a switch in the top-left area:

- `预览`
- `编辑`

Rules:

- `预览`
  - copied blocks render with no layout editing affordances
- `编辑`
  - block-level drag, resize, duplicate, delete, and configure are enabled
- switching from `编辑` back to `预览`
  - persists the latest edited state immediately
  - does not discard in-memory edits

This gives a deterministic save point and keeps preview mode visually stable.

### 6. Persistence model is split by ownership

The system SHALL persist two different workbench families:

- temporary AI workbench sessions
- persistent personal workbench copies

Suggested persistent entity:

```ts
type PersonalWorkbenchSnapshot = {
  id: string;
  title: string;
  sourceConversationId: string;
  sourceWorkspaceId: string;
  sourceTopicKey: string;
  blocks: WidgetSchema[];
  active: boolean;
  mode: 'preview' | 'edit';
  createdAt: string;
  updatedAt: string;
};
```

The temporary AI workbench store and the personal workbench store SHALL remain separate.

### 7. Block interactions are mode-scoped

Block shell behavior SHALL now be scoped by surface and mode:

- AI workbench
  - selected state MAY exist
  - configure MAY remain available only if needed for read-oriented inspection
  - drag and resize SHALL be disabled
- My workbench preview mode
  - drag and resize disabled
  - no authoring affordances
- My workbench edit mode
  - drag handle visible on hover
  - resize handles visible on selection
  - configure / duplicate / delete enabled

If configuration remains available in AI workbench, it SHALL NOT change persistent personal layout state unless the user first saves a copy and edits inside `我的工作台`.

### 8. AI workbench header actions are explicit

The AI workbench header SHALL expose:

- `保存到我的工作台`
- `收起工作台`

Recommended behavior:

- after save succeeds, show a success confirmation
- the UI remains in AI workbench unless the user explicitly navigates to `我的工作台`

This avoids disruptive auto-navigation while still making the save result deterministic.

## Module Boundaries

The implementation SHALL be decomposed into these modules:

- `ai-workbench-header-actions`
  - save action
  - hide action
- `personal-workbench-store`
  - saved tab persistence
  - active tab tracking
  - edit/preview mode persistence
- `personal-workbench-shell`
  - tab strip
  - edit/preview switch
  - visible block surface
- `surface-scoped-block-shell`
  - block affordances conditional on surface and mode
- `snapshot-copy-adapter`
  - exact-copy transform from temporary AI workspace to personal snapshot
- `repositories`
  - IndexedDB storage for personal snapshots
- `shell-navigation`
  - route/shell switching between AI助手 and 我的工作台

## Critical Path

1. Freeze temporary-vs-persistent ownership rules.
2. Freeze personal snapshot persistence shape.
3. Implement shell navigation and personal workbench route/mode.
4. Implement save-to-personal-workbench copy flow.
5. Disable AI-workbench drag/resize affordances.
6. Re-enable block editing only in personal workbench edit mode.
7. Add tests for save, tab persistence, and edit/preview transitions.

## Verification Strategy

Required coverage areas:

- unit
  - snapshot copy transform
  - tab title generation
  - edit/preview persistence reducer
  - surface-scoped affordance policy
- integration
  - AI workbench header save action
  - saved snapshot appears in my-workbench tabs
  - toggling edit/preview preserves edited layout
- Playwright
  - save visible AI workbench into a personal tab
  - verify the temporary AI workbench exposes no drag or resize affordances
  - navigate to 我的工作台 and see copied blocks
  - create multiple snapshots and verify the tab strip remains horizontally navigable
  - switch between two personal tabs and verify each restores its own copied composition
  - edit mode enables drag/resize
  - preview mode disables drag/resize but preserves prior edit result
  - navigate back to AI助手 and verify temporary assistant state is still restorable
