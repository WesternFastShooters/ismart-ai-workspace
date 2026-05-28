## Why

The current workbench query flow allows a protocol widget to be created before its data query has been proven executable. That creates the exact failure mode we want to remove: the AI workbench can show a newly rendered container while the underlying schema fails validation or data fetch and leaves the user with an empty shell.

The next step is to make widget rendering depend on successful query resolution. A candidate widget schema may still need normalization and retries, but only a resolved `schema + data` payload should be allowed into the visible AI workbench.

## What Changes

- Add a render gate for protocol-driven widgets so candidate query schemas must resolve data successfully before the widget is mounted in the AI workbench.
- Add canonical schema normalization and bounded retry behavior for protocol query resolution, including a final fallback schema per block family.
- Add an explicit non-render outcome for failed widget resolution so repeated query failures become a structured agent/tool result instead of a visible empty widget.
- Tighten frontend orchestration and workspace runtime behavior so active workbench patches consume resolved slice payloads rather than speculative candidate widget configs.
- Extend backend workbench query responses and validation errors to support machine-readable repair and retry decisions.

## Capabilities

### New Capabilities
- `resolved-widget-query-gating`: Defines the pre-render resolution gate, retry policy, fallback schema behavior, and failed-widget suppression rules for protocol-driven workbench containers.

### Modified Capabilities
- `agent-workspace-orchestration`: Renderable workbench turns now require resolved protocol data before emitting a mountable workspace patch.
- `backend-api-persistence`: Workbench query handling now needs canonical normalization and machine-readable invalid-schema feedback for bounded retries.
- `schema-topic-workbench`: The AI workbench runtime now mounts only resolved protocol slices and suppresses candidate widgets that fail query resolution.

## Impact

- Frontend orchestration and runtime: `apps/web/src/agent/orchestrator.ts`, `apps/web/src/shell/AppShell.tsx`, `apps/web/src/workspace/factories.ts`, `apps/web/src/store/workspaceStore.ts`, `apps/web/src/blocks/*`
- Frontend/backend protocol types: `packages/shared/src/protocols.ts`, generated shared API contracts
- Backend workbench query path: `apps/api/internal/workbench/service.go`, `apps/api/internal/workbench/queryschema/*`, `apps/api/internal/http/handlers/handlers.go`, OpenAPI schemas
- Tests and specs covering query resolution, retries, fallback schemas, and render gating
