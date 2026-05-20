## 1. Project Setup

- [ ] 1.1 Initialize the frontend app shell in `/Users/mingrui/Project/AI workspace` with React, TypeScript, and the base folder structure for app, agent, workspace, db, and shared modules
- [ ] 1.2 Add and configure core dependencies for Ant Design, Ant Design X, Zustand, TanStack Query, Dexie, Zod, and chart rendering
- [ ] 1.3 Add a shared type/protocol module for intents, plan steps, tool calls, citations, context anchors, workspace sessions, widgets, and workspace patches
- [ ] 1.4 Freeze stable identifiers and contracts for conversations, workspaces, regions, widgets, anchors, events, and test ids before vertical feature wiring begins

## 2. Local Data and Repository Layer

- [ ] 2.1 Define the IndexedDB schema for users, bugs, projects, revenue snapshots, knowledge documents, conversations, messages, workspace sessions, workspace events, context anchors, retrieval hits, and tool execution traces
- [ ] 2.2 Seed local mock data for the MVP bug, knowledge, and revenue domains
- [ ] 2.3 Implement repository functions and tool-facing query/write helpers for bugs, knowledge retrieval, revenue summaries, and related-project lookups

## 3. Agent Orchestration

- [ ] 3.1 Implement deterministic intent classification for pure chat, query, action, knowledge, and follow-up query flows
- [ ] 3.2 Implement execution-policy mapping so each intent determines tool usage, approval requirements, workspace requirements, and workspace reuse behavior
- [ ] 3.3 Implement the orchestrator pipeline that builds plan steps, enters pending approval for write actions, invokes approved tool calls, records citations, and emits structured workspace commands
- [ ] 3.4 Implement one-pending-approval-per-conversation behavior plus explicit cancel/reject handling
- [ ] 3.5 Persist context anchors, retrieval hits, and tool/workspace trace records for later follow-up and UI explainability

## 4. Workspace Runtime and Widgets

- [ ] 4.1 Implement the workspace session store and normalized patch engine with `replaceWidget`, `appendWidgetItems`, `appendRegionWidget`, `removeWidget`, and `updateWorkspaceMeta` operations
- [ ] 4.2 Implement the `bug_dashboard`, `knowledge_brief`, and `revenue_dashboard` templates with constrained region rules
- [ ] 4.3 Implement the MVP widget registry including metric cards, bug table, knowledge summary, citation list, revenue trend, related projects table, and activity timeline
- [ ] 4.4 Implement one active workspace per active conversation, same-domain reuse, and revenue follow-up append behavior using stored context anchors

## 5. Chat UI and End-to-End Demo Flows

- [ ] 5.1 Build the left-pane chat experience with a lightweight conversation list, one active conversation at a time, message stream, sender, and visible planning/approval/tool execution states
- [ ] 5.2 Build the right-pane workspace shell with active workspace rendering and incremental patch updates
- [ ] 5.3 Wire the bug flow end to end: query bugs, propose create/assign bug actions, require approval, and patch the active bug dashboard after execution
- [ ] 5.4 Wire the knowledge flow end to end: retrieve local knowledge, answer with citations, and apply the deterministic chat-only versus `knowledge_brief` branching rule
- [ ] 5.5 Wire the revenue flow end to end: render revenue summary, accept a related-project follow-up, and append the project table below the revenue view
- [ ] 5.6 Add stable test ids and fixture hooks for the mandatory integration and journey flows

## 6. Validation and Presentation Readiness

- [ ] 6.1 Add `logic-unit` tests for intent classification, execution-policy mapping, approval-state transitions, context-anchor resolution, patch reduction, and knowledge branching
- [ ] 6.2 Add `component-unit` tests for conversation list, pending approval card, workspace shell, knowledge brief, revenue dashboard append rendering, and bug list append rendering
- [ ] 6.3 Add `integration` tests for approved bug writes, revenue follow-up append, missing-anchor safe failure, and conversation-scope switching
- [ ] 6.4 Add `journey` tests for bug approve path, bug reject path, knowledge chat-only path, knowledge brief path, revenue follow-up path, and conversation isolation path
- [ ] 6.5 Validate that workspace events, approval states, retrieval hits, and execution traces are visible and replayable enough for demo explanation
- [ ] 6.6 Add sample prompts, empty states, and polished copy so the demo is ready for interview walkthroughs
- [ ] 6.7 Document how to run the demo, switch between stable mock orchestration and future LLM integration, and present the three MVP scenarios
