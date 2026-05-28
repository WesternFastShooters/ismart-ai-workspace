# Proposal: Implement Agentic Workbench Query/Delta Protocol

## Why

The repository now has:

- a normalized PMO SQLite schema under `pmo_*`
- a controlled workbench runtime with pre-defined widgets
- a browser orchestrator that still calls fixed backend DTO endpoints

The next step is to let an agent behave more like a cloud Manus-style agent:

- infer which pre-defined block to use
- generate a legal query schema for that block
- fetch business data through a graph query layer
- adapt graph results into block payloads
- let editable blocks emit deltas that map back to controlled business commands

Without this protocol layer, either:

- the backend must keep adding one endpoint per widget shape
- or each frontend widget must become too smart about backend data assembly

Both directions scale poorly.

## What Changes

This change defines the implementation plan for:

- pre-defined block definitions on the frontend
- `QuerySchema` and `MutationDelta` shared protocols
- backend `QuerySchema -> GraphQL -> Adapter -> SlicePayload` read flow
- backend `MutationDelta -> Command -> Domain -> DB -> WorkspacePatch` write flow
- field catalog and graph-query constraints over the current PMO schema

## Scope

In scope:

- OpenSpec implementation plan
- file-by-file change map
- backend and frontend module responsibilities
- graph query integration choice
- schema constraints against current `pmo_*` tables

Out of scope:

- implementing all protocol code in this change
- replacing all existing topic endpoints immediately
- moving the orchestrator from web to backend in this phase

## Success Criteria

- the project has a concrete implementation blueprint tied to current files
- the read chain and write chain are both specified end-to-end
- the plan explains how pre-defined blocks, graph query compilation, and PMO table constraints fit together
- the plan is incremental and can coexist with current endpoints
