## 1. UmiJS Foundation

- [ ] 1.1 Replace the current lightweight shell assumption with a UmiJS application scaffold in `/Users/mingrui/Project/AI workspace`
- [ ] 1.2 Freeze route structure, root providers, layout mounting, and pane-state contracts before UI migration begins
- [ ] 1.3 Preserve the existing orchestration, repository, and workspace protocol modules behind framework-agnostic interfaces
- [ ] 1.4 Define stable test ids for `global-nav`, `assistant-panel`, `workspace-canvas`, `canvas-collapse-rail`, `view-mode-switcher`, and route-scoped conversation surfaces

## 2. Three-Zone Shell

- [ ] 2.1 Implement the left `global-navigation` rail with brand, section entries, active state, and settings area
- [ ] 2.2 Implement the center `assistant-panel` shell for message stream, prompts, approval cards, traces, and sender
- [ ] 2.3 Implement the right `workspace-canvas` shell with header chrome, title, domain badge, view switcher, actions row, and scrollable content region
- [ ] 2.4 Implement deterministic canvas visibility state with `hidden`, `open`, and `collapsed`

## 3. Canvas Runtime and View Modes

- [ ] 3.1 Implement canvas auto-open rules for workspace-producing turns and non-forcing behavior for chat-only turns
- [ ] 3.2 Implement `collapsed` and `hidden` canvas behavior so suppressed visual state does not discard workspace patches or session state
- [ ] 3.3 Implement system-owned view mode switching with allowed mode rules per workspace domain
- [ ] 3.4 Adapt the existing workspace template runtime into the canvas composition layer with fixed regions such as `hero-summary`, `primary-data-view`, `secondary-insights`, `recommended-actions`, and `activity-trace`

## 4. UmiJS Integration

- [ ] 4.1 Mount conversation-state and workspace-state through the UmiJS app shell without coupling view modules to repositories
- [ ] 4.2 Wire route-level conversation scope for `/ai/workspace` and `/ai/workspace/:conversationId`
- [ ] 4.3 Preserve approval-gated writes, follow-up anchors, and workspace patches in the new shell
- [ ] 4.4 Keep chat/canvas state ownership split explicit so the sender draft, chat scroll, canvas visibility, canvas scroll, and selected view mode do not leak into one reducer by accident

## 5. Visual and Interaction Polish

- [ ] 5.1 Match the middle-platform information hierarchy from the approved reference direction: enterprise left rail, assistant center column, business analytics canvas on the right
- [ ] 5.2 Add canvas empty states, restore affordances, and "no active workspace" placeholders that still leave chat fully usable
- [ ] 5.3 Add canvas header actions for collapse and restore, and define disabled/coming-soon states for unsupported view modes rather than fabricating behavior
- [ ] 5.4 Ensure the desktop-first shell degrades predictably on narrower widths by collapsing nav and defaulting canvas to hidden/drawer behavior

## 6. Automated Verification

- [ ] 6.1 Add `logic-unit` tests for canvas visibility transitions, auto-open policy, view mode eligibility, and route-to-conversation resolution
- [ ] 6.2 Add `component-unit` tests for global navigation, assistant panel, pending approval card, canvas chrome, collapse rail, and view switcher
- [ ] 6.3 Add `integration` tests for workspace-producing auto-open, chat-only non-open, collapsed-canvas patch persistence, and conversation route switching
- [ ] 6.4 Add Playwright E2E coverage for the approved shell journeys:
  - open AI workspace route
  - bug query opens canvas
  - collapse canvas and continue chatting
  - follow-up patch while collapsed
  - approval flow patches active canvas
  - conversation isolation across routes
- [ ] 6.5 Document local run instructions for UmiJS dev mode, mock mode, and DeepSeek hybrid mode in the final implementation branch
