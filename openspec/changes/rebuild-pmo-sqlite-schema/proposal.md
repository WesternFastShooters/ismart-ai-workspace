# Proposal: Rebuild SQLite Into A Normalized PMO Schema

## Why

The current SQLite schema is still a demo skeleton:

- only 8 business tables
- JSON-encoded relationships such as `relatedProjectIdsJson` and `tagsJson`
- no PMO governance entities such as change requests, risks, issues, meetings, approvals, or budgets
- no login-ready user model

That shape is not sufficient for a qualified PMO system and it is now blocking follow-up backend and frontend work.

## What Changes

This change rebuilds the database layer only:

- replace the old flat demo tables with a normalized PMO schema
- add auth-ready user, role, and permission tables
- add project governance, planning, delivery, finance, collaboration, and audit tables
- remove JSON-stored many-to-many relations and replace them with link tables
- keep the current Go service layer readable during this phase by exposing compatibility SQL views for the existing read models

## Scope

In scope:

- OpenSpec documentation for the database refactor
- SQLite migration redesign
- deterministic seed redesign
- compatibility persistence bridge for current repository queries
- database-focused test updates

Out of scope:

- HTTP handler changes
- service-layer refactors
- frontend API or widget changes
- login API implementation

## Success Criteria

- `apps/api/migrations/001_init.sql` defines a normalized PMO schema
- the schema includes login-ready user ownership tables
- the seed can rebuild the committed demo DB against the new schema
- existing repository queries still read through compatibility views so the current API surface keeps working until the next phase
