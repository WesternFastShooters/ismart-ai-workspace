## Context

The current Go backend already owns SQLite, migrations, seed, and repository access. The remaining problem is schema quality rather than runtime ownership.

The old schema is intentionally thin and demo-oriented. It does not model:

- portfolio and program hierarchy
- project membership and governance
- requirements versus changes versus risks versus issues
- budgets, actual costs, and approval flows
- meetings, weekly reports, and action items
- auth-ready users, roles, and permissions

At the same time, the current API and service code still expects the original flat read models such as `User`, `Project`, `Requirement`, `Task`, and `RevenueSnapshot`.

This change therefore needs two properties at once:

1. the physical schema must become a correct PMO schema
2. the current code must keep reading without a simultaneous product rewrite

## Goals

- Replace the old SQLite demo tables with a normalized PMO schema.
- Add auth-ready identity and authorization tables at the database layer.
- Remove JSON-based relationship storage and replace it with relational link tables.
- Preserve current repository query behavior during the database-first phase.
- Keep bootstrap deterministic and committed demo data rebuildable.

## Non-Goals

- Expose login APIs in this phase.
- Rework OpenAPI contracts in this phase.
- Rewrite service logic around the richer schema in this phase.
- Add every possible derived report query now.

## Hard Decisions

### 1. The physical schema SHALL move to normalized snake_case tables

The old `User`, `Project`, `Requirement`, `Task`, `Milestone`, `Bug`, `RevenueSnapshot`, and `KnowledgeDoc` tables are removed as physical tables.

The new physical schema uses normalized snake_case tables, grouped as:

- organization and auth
- portfolio and project master data
- planning and execution
- requirements and change management
- risks, issues, and defects
- finance and revenue
- collaboration and knowledge
- workflows, approvals, notifications, and audit

### 2. The database SHALL be auth-ready even before login APIs exist

The schema adds:

- `user_account`
- `role`
- `permission`
- `user_role`
- `role_permission`

`user_account` stores username, email, password hash, and account status so the next code phase can add login without another database rewrite.

### 3. The database-first phase SHALL preserve current repository reads through compatibility views

Current Go repositories and `sqlc` code still read from the old logical shapes. To avoid coupling this schema rewrite to a service rewrite, the migration defines compatibility views:

- `User`
- `Project`
- `Requirement`
- `Task`
- `Milestone`
- `Bug`
- `RevenueSnapshot`
- `KnowledgeDoc`

These views project the normalized schema back into the current read model.

For the one current write path that still inserts through the legacy shape, the migration adds an `INSTEAD OF INSERT` trigger for the `Bug` compatibility view.

### 4. JSON relationship fields SHALL be replaced with relational link tables

The old JSON columns are removed from the physical schema:

- `relatedProjectIdsJson`
- `tagsJson`

They are replaced with:

- `revenue_project_link`
- `document_tag`

The compatibility views recompose legacy JSON strings only for the current read path.

### 5. Seed data SHALL populate normalized tables directly

The seed no longer inserts into the legacy logical tables. It writes directly into the normalized tables and lets compatibility views serve the current code.

## Schema Groups

### Organization and auth

- `organization`
- `department`
- `user_account`
- `role`
- `permission`
- `user_role`
- `role_permission`

### Portfolio and project master data

- `portfolio`
- `program`
- `project`
- `project_phase`
- `project_status_history`
- `project_member`

### Planning and execution

- `wbs_node`
- `task`
- `task_dependency`
- `milestone`
- `resource_allocation`
- `timesheet`

### Requirements and change management

- `requirement`
- `requirement_relation`
- `change_request`
- `change_impact`

### Risk, issue, and defect

- `risk`
- `risk_response_action`
- `issue`
- `bug`

### Finance and revenue

- `budget_plan`
- `cost_actual`
- `revenue_snapshot`
- `revenue_project_link`

### Collaboration and knowledge

- `meeting`
- `meeting_minutes`
- `meeting_action`
- `weekly_report`
- `document`
- `tag`
- `document_tag`
- `attachment`
- `comment`

### Workflow, approval, and audit

- `workflow_definition`
- `workflow_instance`
- `approval_instance`
- `approval_step`
- `notification`
- `audit_log`

## Verification Strategy

- migration applies to an empty SQLite file
- bootstrap rebuilds deterministic PMO demo data on the normalized schema
- current repository reads still succeed through compatibility views
- the existing bug write path still works through the compatibility trigger
