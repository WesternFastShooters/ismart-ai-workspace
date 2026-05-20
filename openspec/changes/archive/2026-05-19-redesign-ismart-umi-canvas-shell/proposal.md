# Proposal: Redesign ismart AI Workspace into a UmiJS Canvas Shell

The current demo proves the orchestration model, approval gate, workspace patching, and schema-driven widgets, but its frontend shell is still a lightweight Vite demo. The next iteration must look and behave like an `ismart` middle-platform application rather than a prototype. The user supplied a reference showing a three-zone desktop shell:

- left: global `ismart` navigation
- center: AI chat and execution panel
- right: business canvas with view controls, metrics, tables, charts, and AI-recommended actions

The right canvas must be collapsible like the ChatGPT web canvas experience. The frontend framework must be standardized to `UmiJS`, because the goal is a middle-platform style application that can later scale to routes, layout plugins, model layering, and enterprise app conventions.

This change does not introduce new business domains. It upgrades the presentation architecture, page shell, interaction contract, and verification plan around the existing `bug`, `knowledge`, and `revenue` orchestration model.

## Why

- The interview story is stronger when the product looks like a real `ismart` application rather than a component demo.
- `UmiJS` is a better fit for a middle-platform shell, route layout, plugin ecosystem, and future expansion into more pages and app modules.
- The canvas metaphor needs explicit rules for open, collapse, restore, view switching, and follow-up patch rendering. The current spec only says "right workspace" and leaves too much frontend behavior implicit.
- A large UI rewrite without a new OpenSpec would force future coding to guess about layout ownership, route structure, and Playwright journeys.

## What Changes

- Replace the lightweight Vite app shell assumption with a `UmiJS` application shell requirement.
- Introduce a three-zone desktop layout:
  - global left navigation rail
  - chat/assistant middle panel
  - collapsible workspace canvas on the right
- Define canvas lifecycle, collapse/expand behavior, and auto-open rules.
- Define a workspace chrome layer for title, breadcrumbs/context, view tabs, filters, and canvas actions.
- Define how schema-generated widgets render inside a canvas template without letting the model control raw layout.
- Define implementation modules, dependency boundaries, migration order, and parallel work rules for the frontend rewrite.
- Define required unit, integration, and Playwright end-to-end coverage for the redesign.

## Scope

This change affects:

- `app shell and layout`
- `frontend framework choice`
- `workspace chrome and canvas state`
- `chat/canvas interaction behavior`
- `schema-to-view rendering rules`
- `frontend verification strategy`

This change does not affect:

- approval policy for writes
- existing business domains and mock data
- indexedDB-first demo architecture
- schema-driven orchestration principles

## New/Updated Capabilities

- `umi-shell-and-navigation`: The application SHALL run under a UmiJS shell with enterprise navigation and route layout.
- `chat-canvas-workspace`: The UI SHALL support a center chat panel and a right-side collapsible workspace canvas with deterministic open/close rules.
- `workspace-view-modes`: The canvas SHALL expose supported view modes by domain without allowing arbitrary LLM-generated layout.
- `frontend-verification-for-redesign`: The project SHALL define required unit, integration, and Playwright journeys for the redesigned shell before implementation begins.
