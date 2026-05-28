## Why

The project is preparing to add a cloud-hosted agent process with intent recognition, planning, tool orchestration, memory, subagents, and command execution, but the current frontend and backend contracts are still shaped around a browser-local orchestrator. If the core agent is built before the surrounding protocols are stabilized, the frontend, backend, and workbench runtime will all need to be redesigned twice.

## What Changes

- Define a backend-owned agent gateway contract that fronts a separate cloud agent process and gives the web app one stable integration surface.
- Define a typed run event stream for token output, plan progress, tool execution, approvals, controlled errors, and workbench render events.
- Define a slash-command surface so `/command ...` input can be discovered, submitted, approved, and rendered without hardcoding business execution in the browser.
- Define the restricted genUI/render-contract model that lets the backend compile legal workbench payloads instead of allowing free-form UI output from the agent.
- Clarify frontend, backend-service, and future agent-process responsibilities so the outer shell can be built before the agent core exists.
- Implement only the peripheral shell in this phase: shared contracts, backend/frontend adaptations, and a mock agent adapter that can drive end-to-end integration tests.

## Capabilities

### New Capabilities
- `cloud-agent-gateway-protocol`: Backend session, run, approval, and stream contracts that isolate the frontend from the future agent process.
- `agent-command-surface`: Slash-command discovery, structured submission, approval handling, and workbench-render integration for command-driven turns.

### Modified Capabilities
- `agent-workspace-orchestration`: Turn orchestration requirements expand from browser-local orchestration only to backend-streamed run events and render-contract delivery.
- `frontend-backend-data-integration`: Frontend/backend integration requirements expand to include agent-gateway streaming and backend-owned render-contract compilation.
- `verification-readiness`: Verification requirements expand to mandate unit and integration coverage for the phase-one cloud-agent gateway shell, mock adapter flows, and streamed genUI workbench closure paths.

## Impact

- Affects `apps/api` route design, run/session persistence, approval state handling, and future agent-process adapter boundaries.
- Affects `apps/web` chat input parsing, event stream consumption, staged render playback, command palettes, and approval UX.
- Affects shared protocol contracts for run events, command metadata, approvals, and render contracts.
- Does not implement the real cloud agent core itself in this change; phase-one execution uses a mock agent adapter for integration verification.
