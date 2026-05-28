## 1. Shared Protocol Foundation

- [x] 1.1 Define shared session, run, and streamed-event protocol types for the future cloud-agent gateway
- [x] 1.2 Define shared slash-command metadata, command submission envelope, and approval action payloads
- [x] 1.3 Define shared restricted render-contract payloads for agent-driven workbench rendering
- [x] 1.4 Define the phase-one mock-agent IR so the mock adapter emits high-level run events and intents rather than final UI payloads

## 2. Backend And Frontend Peripheral Adaptation

- [x] 2.1 Add backend API contracts for session creation, message submission, SSE streamed run consumption, and approval confirm/cancel
- [x] 2.2 Add backend command-registry metadata endpoints so the frontend does not hardcode slash-command behavior
- [x] 2.3 Adjust backend routing and middleware so SSE run streams are not blocked by the generic 30-second timeout path
- [x] 2.4 Add backend audit/persistence boundaries for pending approvals and run status without implementing full memory or planner persistence
- [x] 2.5 Keep frontend local conversation and workspace persistence as the phase-one UX history model while mapping conversations to backend sessions and runs
- [x] 2.6 Add frontend support for detecting slash-command input and submitting normalized command envelopes
- [x] 2.7 Add frontend streamed-event consumption for text tokens, plan updates, tool progress, approvals, and terminal run state
- [x] 2.8 Add frontend handling for backend-emitted render contracts and workbench playback without allowing free-form UI payloads
- [x] 2.9 Keep the current browser orchestrator path available behind a controlled fallback while the gateway path is incomplete

## 3. Mock Agent Adapter

- [x] 3.1 Add a backend gateway runtime skeleton that can translate mock executor output into the shared event stream
- [x] 3.2 Implement only a deterministic/mock agent adapter for this phase rather than a real planner/memory/subagent runtime
- [x] 3.3 Restrict the phase-one mock command set to already supportable backend capabilities such as query/read commands, create-bug, and requirement update/assign-style flows
- [x] 3.4 Cover representative PMO slash-command flows through the mock adapter so the outer shell can be validated end to end

## 4. Verification

- [x] 4.1 Add backend integration coverage for gateway session/message/approval endpoints, SSE stream framing, and deterministic mock-event emission
- [x] 4.2 Add frontend integration coverage for slash-command submission, streamed run rendering, approval UX, and render-contract playback
- [x] 4.3 Add end-to-end integration coverage that proves the frontend -> backend gateway -> mock agent -> workbench path works before the real agent exists
- [x] 4.4 Verify that phase-one command coverage stays within the agreed supportable backend capability set
- [x] 4.5 Document the phased rollout path from mock gateway executor to real cloud agent process

## 5. Unit Test Coverage

- [x] 5.1 Add frontend unit coverage for slash-command detection, command envelope normalization, and conversation-to-session mapping
- [x] 5.2 Add frontend unit coverage for streamed-event reduction, pending-approval transitions, staged render handling, and controlled error termination
- [x] 5.3 Add backend unit coverage for SSE event framing, run-state transitions, approval-state transitions, and restricted render-contract compilation
- [x] 5.4 Add mock-agent unit coverage for supported prompt or command routing, unsupported-command failure, and high-level intent emission

## 6. Integration Scenario Coverage

- [x] 6.1 Add integration coverage for natural-language input -> token stream -> restricted render contract -> backend data fetch -> visible UI render
- [x] 6.2 Add integration coverage for natural-language rendered UI interaction -> backend request accepted -> backend-truth refresh
- [x] 6.3 Add integration coverage for slash-command input -> token stream -> approval/render path -> backend service handling
- [x] 6.4 Add integration coverage for controlled stream failure, duplicate approval handling, and one-pending-approval enforcement
