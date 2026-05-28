## Context

The current protocol workbench path can generate a `QuerySchema`, request `SlicePayload`, and immediately create or patch a visible widget in one orchestration pass. That is acceptable only when query compilation and fetch are guaranteed to succeed. Today they are not: `QuerySchema` validation can fail, follow-up column expansion can drift from catalog legality, and the UI runtime still treats a candidate protocol widget as renderable before its data request has been proven executable.

The target architecture still keeps pre-defined containers and frontend-owned widget configs. The change is not to remove schema/config from the frontend. The change is to introduce a resolution boundary:

- agent/orchestrator produces a candidate widget config
- query resolution normalizes, validates, retries, and fetches data
- only a resolved `widget config + slice payload` may enter the active AI workbench

This boundary needs to exist in both first-render and follow-up/requery flows. It also needs a bounded retry policy and a final non-render outcome so the workbench never shows an empty shell caused by schema resolution failure.

The concrete verification scenarios for "frontend schema maps to correct backend graph query expression" are tracked in:

- `openspec/changes/gate-widget-render-on-resolved-query/verification-matrix.md`

## Goals / Non-Goals

**Goals:**
- Gate protocol widget mounting on successful query resolution and data fetch.
- Make query resolution deterministic through canonical normalization, machine-readable validation failures, and bounded retries.
- Preserve pre-defined renderer containers while ensuring each visible container is backed by resolved data.
- Provide a final fallback schema per block family so common field drift can self-heal before giving up.
- Ensure repeated resolution failure suppresses the widget and returns a structured failure outcome instead of a visible empty state.

**Non-Goals:**
- Replace frontend widget config/schema with free-form graphSQL.
- Move orchestration out of the web app in this change.
- Implement an unrestricted generic query language for the frontend.
- Redesign every renderer family at once; phase 1 focuses on protocol data-grid flows and shared runtime hooks that other renderers can reuse later.

## Decisions

### 1. Introduce a candidate-vs-resolved widget boundary

The runtime will distinguish:

- `CandidateWidgetQuery`: widget config plus candidate query schema
- `ResolvedWidgetData`: canonical query schema id plus fetched slice payload

Only resolved payloads are allowed into `createWorkspace`, `createProtocolDataGridWorkspace`, and follow-up patch operations. This keeps the workbench store free of speculative widgets whose data request may still fail.

Alternative considered:
- Keep current flow and show loading/error inside mounted widgets.

Rejected because it preserves the empty-shell failure mode and lets the AI workbench claim success before data exists.

### 2. Resolve queries before creating or patching visible widgets

Frontend orchestration will call a shared resolver before it produces any protocol workspace patch. The resolver will:

1. build the candidate query schema
2. normalize it against current catalog constraints
3. call backend query
4. if query fails with repairable schema errors, rebuild and retry
5. if needed, retry once with a block-specific fallback schema
6. return either resolved payload or a non-render failure

This applies to:

- first render from `orchestrator.ts`
- follow-up column expansion from `orchestrator.ts`
- requery after write refresh from `AppShell.tsx`

Alternative considered:
- Let backend resolve everything and return a mountable widget payload directly.

Rejected for now because widget config is still frontend-owned and current architecture already expects containers to request data by config. The smaller change is to insert resolution before mount, not collapse container/runtime ownership.

### 3. Keep frontend schema/config, but make backend the canonical legality authority

Frontend normalization will remove obviously illegal states before request, but backend remains the canonical source of legality. The backend query path will add machine-readable invalid-schema details so the frontend can retry predictably instead of parsing free-form error strings.

Planned response shape:

- error code such as `INVALID_QUERY_SCHEMA`
- typed reasons such as `unknown_field`, `invalid_sort`, `invalid_filter_op`, `unsupported_renderer`
- optional repair hints such as fields/sorts/filters to drop and fallback fields to restore

Alternative considered:
- Depend entirely on frontend-local validator parity.

Rejected because catalog drift, historical widget state, and backend-only invariants still make frontend-only legality insufficient.

### 4. Use bounded retries with a canonical fallback schema

Resolution will use at most three attempts:

1. normalized candidate schema
2. repair-hinted retry
3. block fallback schema retry

If all attempts fail, the container is suppressed and the turn returns a controlled failure result. This avoids infinite retry loops while still making room for automatic repair.

Alternative considered:
- Unbounded retries until backend accepts.

Rejected because it can loop on permanent backend/config faults and makes turn completion unpredictable.

### 5. Make fallback schemas block-owned and minimal

Every protocol block family will expose a fallback schema builder, usually the renderer's required fields plus conservative pagination/sort defaults. Examples:

- requirement grid: `requirement.title`, `requirement.status`
- task grid: `task.title`, `task.status`

Fallback schemas are not for perfect UX; they are for preserving a usable data-backed container when optional columns or sort/filter choices become invalid.

Alternative considered:
- A single generic fallback for every entity.

Rejected because each renderer/entity pair already has distinct required fields and capabilities in the catalog.

## Risks / Trade-offs

- [Retry logic increases orchestration complexity] → Centralize resolution in a shared resolver instead of duplicating retry code in orchestrator, shell, and widgets.
- [Frontend and backend normalizers may drift] → Keep frontend normalization conservative and backend repair authoritative; add tests that assert the same candidate schema resolves identically through both paths.
- [Fallback schemas may hide user intent] → Surface a structured trace/activity entry whenever fallback is used so the user can see that optional query intent was dropped.
- [Suppressing a widget may make the turn feel empty] → Return a controlled assistant/tool failure result that explains the widget was not mounted because data resolution failed.
- [Machine-readable error protocol adds contract churn] → Add it incrementally under workbench query error responses without changing unrelated business endpoints.

## Migration Plan

1. Add shared protocol types for candidate resolution results, structured query errors, and fallback metadata.
2. Add backend structured invalid-schema responses and canonical normalization helpers.
3. Add frontend resolver utility and route orchestrator/query refresh through it.
4. Update workspace creation/patch paths so only resolved payloads are mounted.
5. Add tests for first render, follow-up column expansion, refresh requery, fallback success, and final suppression after retry exhaustion.
6. Implement the matrix families in `verification-matrix.md` in the same layer order: normalization, mapping, retry/fallback, render gate, cross-layer regression.
7. Rollback path: if needed, remove the render gate and keep the structured backend errors; the old direct mount behavior can be restored without DB migration.

## Open Questions

- Whether backend `queryWorkbench` should return normalization metadata on successful repaired execution or only on error-based retries.
- Whether failed widget suppression should appear as a dedicated failure card in the AI workbench or remain chat-only in phase 1.
- Whether non-grid renderers should opt into render gating immediately or after data-grid proves stable.
