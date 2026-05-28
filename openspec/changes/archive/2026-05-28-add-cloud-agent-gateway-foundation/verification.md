# Verification Matrix

This document enumerates the expected verification inventory for the phase-one cloud-agent gateway shell. It is intentionally broader than the minimum task list so implementation does not under-test the new cross-process contracts.

## Unit Test Scenarios

### Frontend input and normalization

- Slash-command detector treats `/command ...` as command input and plain text as natural-language input.
- Slash-command parser extracts command id and raw args for supported commands.
- Empty slash-command input yields a controlled validation result.
- Unknown slash command yields a controlled unsupported-command result without falling through to browser-side execution.
- Leading/trailing whitespace in command input is normalized deterministically.
- Frontend conversation-to-backend-session mapping logic preserves existing local conversation identity while attaching gateway session metadata.

### Frontend streamed-event reduction

- `message_token` events append visible assistant text in order.
- `message_done` seals the assistant text state for the active run.
- `plan_started` and `plan_step_updated` events build the visible progress model deterministically.
- `tool_call_started` and `tool_call_finished` events update tool progress state without requiring plain-text inference.
- `approval_requested` creates pending approval state for the active conversation.
- `approval_resolved` clears or advances pending approval state correctly.
- `render_contract_emitted` produces a staged renderable turn when the workbench is hidden.
- `render_contract_emitted` applies immediately when the workbench is already open and the contract is eligible for immediate apply.
- `error` events produce controlled retryable UI state instead of leaving the run pending forever.
- `run_finished` terminates the run exactly once even if duplicate terminal events appear.

### Frontend render and command safety

- Backend-restricted render contracts are accepted only for known workbench container types.
- Arbitrary or malformed UI payloads are rejected and do not mount arbitrary UI code.
- Slash-command metadata results are rendered deterministically in autocomplete/help UI.
- Unsupported or unauthorized command results remain backend-governed and do not trigger browser-side fallback execution.

### Backend gateway deterministic logic

- SSE event framing serializes typed events with stable event names and payload envelopes.
- Stream writer flushes event frames in order for token, plan, approval, render, error, and finished events.
- Session creation allocates stable session identifiers.
- Run creation allocates stable run identifiers under a session.
- Approval state machine transitions correctly through requested -> confirmed or requested -> cancelled.
- Duplicate approval confirmation or cancellation is handled deterministically.
- One pending approval per conversation/session boundary is enforced deterministically.
- Mock-agent IR conversion accepts high-level intents and rejects unsupported direct UI payload emission.
- Backend render compiler converts high-level UI intent into restricted render contracts only.
- Backend rejects malformed command envelopes before hitting the mock adapter.
- Backend command registry returns only the phase-one supported command set.

### Mock-agent deterministic behavior

- Natural-language mock routing resolves supported read/query prompts into the expected high-level intents.
- Slash-command mock routing resolves supported commands into the expected high-level intents.
- Unsupported prompt/command produces a controlled run error event.
- Mock write intents that require approval emit approval proposals instead of directly mutating backend state.
- Mock read intents emit renderable workbench intents rather than final UI payloads.

## Backend Integration Test Scenarios

### Gateway session and stream behavior

- Create session endpoint succeeds and returns a backend session id.
- Submit natural-language message endpoint starts a run and produces an SSE stream.
- Submit slash-command message endpoint starts a run and produces an SSE stream.
- SSE stream emits token events before the terminal finished event.
- SSE stream emits plan/tool/approval/render events with valid envelope shape.
- Stream endpoint is not terminated by the generic 30-second timeout middleware during normal test execution.
- Controlled gateway errors are serialized as explicit run error events instead of truncated responses.

### Approval and backend state

- Approval request becomes a backend-owned resource with a stable id.
- Confirm approval endpoint resumes the run or finalizes the approved action correctly.
- Cancel approval endpoint clears the pending approval without backend mutation.
- Duplicate approval actions are rejected or ignored deterministically.
- One pending approval rule is enforced across follow-up write attempts.

### Backend capability closure through mock-agent shell

- Mock natural-language read flow can trigger a valid requirement-table render-contract path.
- Mock slash-command read flow can trigger the same requirement-table render-contract path.
- Mock create-bug flow can trigger approval and then backend bug creation through the existing service.
- Mock requirement-update or assign-style flow can trigger approval and then backend requirement-update or delta-backed refresh through the existing service path.
- Command registry metadata endpoint exposes only the agreed phase-one commands.

## Frontend Integration Test Scenarios

### Streamed conversational UX

- User sends natural-language input -> frontend opens or reuses backend session -> receives token stream -> visible text grows progressively.
- User sends slash-command input -> frontend submits normalized command envelope -> receives token stream -> visible text grows progressively.
- Plan and tool progress events render in the visible AI panel while the run is active.
- Controlled stream error transitions the UI into a retryable state instead of infinite loading.

### Streamed genUI and workbench closure

- User sends natural-language input -> mock agent replies with streamed text and a restricted render contract -> frontend stages or plays the workbench result -> backend workbench data is read -> UI renders visible rows correctly.
- User sends slash-command input -> mock agent replies with streamed text and a restricted render contract -> frontend stages or plays the workbench result -> backend workbench data is read -> UI renders visible rows correctly.
- Render contract emitted while workbench hidden stays staged until explicit play.
- Render contract emitted while workbench open applies according to immediate-apply rules.
- Unsupported or malformed render payload does not mount arbitrary UI.

### Rendered UI interaction closure

- After a requirement workbench UI is rendered, user edits a supported field -> frontend sends the correct backend request -> backend accepts it -> visible UI refreshes from backend truth.
- After a requirement workbench UI is rendered, user triggers a supported requirement assign-style update -> frontend sends the correct backend request -> backend accepts it -> visible UI refreshes from backend truth.
- After a bug-oriented command flow is approved and executed, the visible UI shows the canonical backend-created bug row.
- Pending approval UI can be confirmed or cancelled from the frontend controls and the backend receives the correct action.

## End-to-End Integration Scenarios

### Natural-language full shell path

- User sends a natural-language message.
- Mock agent emits progressive token output.
- Mock agent emits plan/tool progress.
- Mock agent emits a restricted render contract.
- Backend workbench data is read successfully.
- Frontend renders the correct UI container and data.
- User interacts with the rendered UI.
- Frontend emits the correct backend request.
- Backend service accepts the request.
- Visible UI refreshes from backend truth.

### Slash-command full shell path

- User sends a supported `/command`.
- Frontend normalizes the command envelope and submits it to the backend gateway.
- Mock agent emits progressive token output.
- If the command is write-capable, mock agent emits an approval proposal and backend owns the approval lifecycle.
- Backend service executes the supported phase-one operation after approval when required.
- If the command is UI-producing, backend emits a restricted render contract and frontend renders the correct container with backend data.
- Any supported UI interaction from that container round-trips to the backend correctly.

## Explicitly Deferred Verification

- Real planner, memory, MCP runtime, or subagent execution correctness.
- Production-grade reconnect and long-lived stream recovery across browser restarts.
- Commands that depend on backend business capabilities intentionally excluded from the phase-one command set, such as create-requirement if that capability is not implemented separately.
