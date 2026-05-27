# OpenSpec Wiki

This directory is the agent-friendly code map for the repository.

It is intentionally different from `openspec/specs`:

- `specs` answers: "what should the product do?"
- `wiki` answers: "where in the repo is that implemented?"

## How To Use This Wiki

Before scanning the whole repository:

1. Read the index pages below.
2. Use the listed files and grep keywords to narrow the search.
3. Verify against the real code instead of assuming the wiki is enough.
4. Read `specs/` or `changes/` only if you need behavior rules or historical decisions.

The wiki is an index, not a classifier. Do not guess the user's intent from a predefined question bucket. Use these pages to find likely code regions, then confirm from code.

## Index Pages

### Repository structure and ownership

[repo-map.md](./repo-map.md)

Use it for:

- workspace ownership
- monorepo layout
- common entry files
- broad grep starting points

### Concrete implementation chain: chat UI to backend to DeepSeek

[ai-chat-deepseek.md](./ai-chat-deepseek.md)

Use it for:

- concrete call chain
- file-level implementation entry points
- environment-variable wiring
- debugging order for this path

## Adjacent Sources

### Behavior contracts

When the code index is not enough and you need expected behavior:

- [../specs/agent-workspace-orchestration/spec.md](../specs/agent-workspace-orchestration/spec.md)
- [../specs/backend-api-persistence/spec.md](../specs/backend-api-persistence/spec.md)
- [../specs/knowledge-assistant/spec.md](../specs/knowledge-assistant/spec.md)

### Design rationale and change history

When you need historical decisions or migration rationale:

- [../changes/replace-node-backend-with-go-sqlite/proposal.md](../changes/replace-node-backend-with-go-sqlite/proposal.md)
- [../changes/replace-node-backend-with-go-sqlite/design.md](../changes/replace-node-backend-with-go-sqlite/design.md)
- [../changes/replace-node-backend-with-go-sqlite/tasks.md](../changes/replace-node-backend-with-go-sqlite/tasks.md)

## Authoring Pattern

Each wiki page should stay compact and operational:

- What questions this page answers
- Where to look first
- End-to-end call chain
- Grep keywords
- Relevant specs or design docs

Avoid long prose if a file list, flow, or table would answer faster.
