## 1. Shared Resolution Contract

- [x] 1.1 Extend shared protocol types with structured workbench query errors, repair hints, and resolved-vs-unresolved query resolution results
- [x] 1.2 Add shared candidate/fallback query schema metadata needed by protocol block families and render gating

## 2. Backend Query Resolution

- [x] 2.1 Add canonical workbench query normalization helpers that can drop illegal fields, sorts, and filters before validation
- [x] 2.2 Return machine-readable invalid-schema responses from the workbench query path so clients can retry without parsing free-form error text
- [x] 2.3 Add backend tests covering repairable schema failure, fallback schema retry inputs, and unresolved query error outcomes

## 3. Frontend Query Resolver

- [x] 3.1 Add a shared frontend protocol query resolver that performs normalize -> query -> repair retry -> fallback retry
- [x] 3.2 Update block definitions to expose canonical fallback schemas for protocol data-grid families
- [x] 3.3 Route orchestrator first-render and follow-up protocol query flows through the shared resolver instead of calling `queryWorkbench` directly
- [x] 3.4 Route write-triggered `requery` refresh flows through the shared resolver instead of issuing direct speculative queries

## 4. Render Gate And Workspace Runtime

- [x] 4.1 Prevent workspace creation and widget patching when protocol query resolution returns unresolved
- [x] 4.2 Ensure only resolved slice payloads are stored in protocol widget metadata for active workbench sessions
- [x] 4.3 Add controlled failure messaging/traces for suppressed widgets so failed protocol renders do not appear as empty containers

## 5. Verification

- [x] 5.0 Implement the scenario families defined in `verification-matrix.md` by layer order: normalization, mapping, retry/fallback, render gate, cross-layer regression
- [x] 5.1 Add frontend tests for successful resolution, repair retry, fallback retry, and final suppression after retry exhaustion
- [x] 5.2 Add backend integration tests that assert invalid query schemas return structured repair data instead of opaque text-only failures
- [x] 5.3 Verify the AI workbench no longer mounts a protocol widget before data resolution succeeds
