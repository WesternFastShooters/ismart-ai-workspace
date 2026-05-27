# Claude Code Entry Point

Before doing a broad repository scan, start here:

1. `openspec/README.md`
2. `openspec/wiki/README.md`

Use these pages as an index:

- `openspec/wiki/repo-map.md`
- `openspec/wiki/ai-chat-deepseek.md`

Interpretation rules:

- `openspec/specs/` = product behavior and constraints
- `openspec/changes/` = proposal, design, and task history
- `openspec/wiki/` = implementation map for quick code navigation

Do not force the user's request into a guessed bucket. Use the wiki to narrow likely code areas, then confirm from real code.

When code movement changes important entry points, update the relevant wiki page in the same PR so future agents do not have to rediscover the path by scanning.
