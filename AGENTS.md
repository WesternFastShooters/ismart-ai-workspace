# Agent Entry Point

Before scanning the whole repository, read these files first:

1. `openspec/README.md`
2. `openspec/wiki/README.md`

Then use the wiki pages as an index:

- `openspec/wiki/repo-map.md`
- `openspec/wiki/ai-chat-deepseek.md`

Use `openspec/specs/` for behavior contracts.

Use `openspec/changes/` for design rationale and historical tradeoffs.

Use `openspec/wiki/` for implementation location, entry points, grep keywords, and debugging paths.

Do not force the user's request into a guessed category. Use the wiki to find likely code regions, then verify in the actual code.

If you discover that an important implementation path moved, update the matching `openspec/wiki/*.md` page in the same change.
