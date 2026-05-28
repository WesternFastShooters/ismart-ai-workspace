# Proposal: Design A Metadata-Driven GenUI Workbench Backend Protocol

## Why

The current backend contract is still topic-specific and fixed-shape:

- `/api/requirements`
- `/api/requirements/views/gantt`
- `/api/requirements/views/tree`
- `/api/requirements/views/chart`
- `/api/tasks`
- `/api/milestones`
- `/api/projects/dashboard`

That works for the current demo slices, but it does not scale to the intended AI workbench model where:

- the user can ask for different columns at runtime
- the same entity may render as table, gantt, kanban, chart, detail, or form
- the user can ask to add or remove fields from the current slice
- some generated views are editable and need to mutate PMO data safely

The problem is not just data transport. It is the contract boundary between:

- AI-generated view intent
- system-owned slice families
- normalized PMO persistence
- approval-gated business writes

## What Changes

This change defines a new backend protocol layer for the AI workbench:

- metadata endpoints that describe entities, fields, slice families, and supported commands
- a controlled query protocol that returns `slice schema + slice data`
- a controlled command protocol that executes finite business actions instead of arbitrary UI writes
- compatibility rules so existing fixed endpoints can coexist during migration

## Scope

In scope:

- OpenSpec design for GenUI backend protocol
- endpoint grouping and request/response envelopes
- mapping from current PMO schema to runtime field catalog
- phased implementation plan for Go backend and frontend orchestrator integration

Out of scope:

- implementing all endpoints in this change
- replacing the current workbench renderer immediately
- allowing arbitrary JSX or arbitrary SQL from the model

## Success Criteria

- the protocol is grounded in the current `pmo_*` schema and current workbench runtime
- the design explains how runtime-added columns are resolved safely
- the design explains how editable AI-generated slices mutate PMO data without requiring infinite bespoke APIs
- the plan is implementable in the current Go + OpenAPI + workbench architecture
