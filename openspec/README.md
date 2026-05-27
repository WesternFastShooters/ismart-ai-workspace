# OpenSpec Guide

`openspec` in this repository now serves three different jobs:

1. `specs/`
   Behavior contracts. These files describe what the system should do.
2. `changes/`
   Proposal, design, and task history for scoped changes.
3. `wiki/`
   Code-navigation notes for agents and humans. These files answer "where should I look in code first?"

If an agent is trying to understand the repository, the recommended order is:

1. Read [wiki/README.md](./wiki/README.md).
2. Use the wiki pages as a code index.
3. Open the linked code files and verify against the real implementation.

Use `specs/` when the question is about product behavior, constraints, or acceptance rules.

Use `changes/` when the question is about why a change happened, what was deliberately chosen, or what tradeoffs were made.

Use `wiki/` when the task needs implementation location, runtime flow, ownership boundaries, debugging entry points, or grep keywords.

## Fast Entry Points

- Project structure and ownership:
  - [wiki/repo-map.md](./wiki/repo-map.md)
- AI chat and DeepSeek wiring:
  - [wiki/ai-chat-deepseek.md](./wiki/ai-chat-deepseek.md)
- Stable architecture constraints:
  - [specs/monorepo-workspace-topology/spec.md](./specs/monorepo-workspace-topology/spec.md)
  - [specs/backend-api-persistence/spec.md](./specs/backend-api-persistence/spec.md)
- Current backend migration design:
  - [changes/replace-node-backend-with-go-sqlite/design.md](./changes/replace-node-backend-with-go-sqlite/design.md)

## Maintenance Rule

When a PR changes implementation topology or moves important entry points, update the matching `openspec/wiki/*.md` page in the same PR. The wiki is meant to be a durable index, not a one-time note.
