## Why

`ismart` currently spreads project operations, knowledge lookup, and business analysis across separate pages and workflows, which makes PMO-style tasks slow to execute and hard to follow through in one session. We need an interview-ready demo that shows how a chat-driven AI workspace can turn natural language into stable task orchestration, data retrieval, knowledge answers, and incremental UI updates.

## What Changes

- Create an `ismart` AI workspace demo with a dual-pane experience: chat-driven interaction on the left and a dynamic business workspace on the right.
- Support a lightweight persisted conversation list with one active conversation at a time in the MVP UI.
- Add an agent orchestration layer that classifies intents, extracts parameters, decides when to call tools, and emits controlled workspace commands instead of free-form UI.
- Require explicit user approval before any write operation executes, so create/assign actions go through a proposal -> approval -> execution flow.
- Add local PMO-style data and repositories in IndexedDB to simulate bugs, related projects, revenue snapshots, users, messages, workspace sessions, and knowledge documents.
- Support three MVP interaction flows:
  - bug query -> bug creation/assignment -> list patch update
  - knowledge question -> cited answer -> chat-only or lightweight knowledge card according to the deterministic branching rule
  - revenue summary -> follow-up question for related projects -> incremental table appended below the chart/report
- Add a workspace runtime with templates, widget registry, patch operations, and context anchors so follow-up questions can reuse prior results.
- Add visible execution traces for planning, approval states, tool calls, and workspace updates so the demo is explainable in interviews.

## Capabilities

### New Capabilities
- `agent-workspace-orchestration`: Route natural language into intents, tool calls, workspace commands, and replayable patch events.
- `bug-operations-workspace`: Query bugs and create/assign bugs through an approval-gated flow while incrementally updating a bug dashboard workspace.
- `knowledge-assistant`: Answer role/project questions using local knowledge retrieval and cite supporting source snippets.
- `revenue-analysis-followups`: Show revenue summaries and support follow-up questions that append related project data into the active workspace.
- `verification-readiness`: Define required verification layers, critical scenarios, and readiness gates so downstream agents do not guess what to test or when to test it.

### Modified Capabilities

None.

## Impact

- Affected systems:
  - chat UI and conversation state
  - agent orchestration and tool execution pipeline
  - workspace runtime, template rules, and widget registry
  - IndexedDB schema and mock repository layer
- New dependencies likely needed:
  - Ant Design / Ant Design X
  - Zustand
  - TanStack Query
  - Dexie
  - Zod
  - AntV Charts
- Main code areas that will be created:
  - app shell and layout
  - agent protocols and planners
  - repositories and mock data seeders
  - workspace templates and widgets
  - verification assets and automated test suites
