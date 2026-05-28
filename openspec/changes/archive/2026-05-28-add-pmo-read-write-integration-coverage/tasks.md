## 1. Verification Contract

- [x] 1.1 Define and land the closure scenario matrix for requirement read/write, bug approval write, other PMO read-only renders, and advanced requirement interactions
- [x] 1.2 Update spec or wiki references so the required integration test locations for PMO closure coverage are discoverable

## 2. Requirement Read/Write Closure

- [x] 2.1 Extend backend router integration coverage to prove requirement write persistence and reread-backed payload refresh
- [x] 2.2 Add frontend integration coverage for requirement table edit -> delta preview/execute -> UI refresh with persisted value
- [x] 2.3 Add integration coverage for requirement add-column requery that refreshes only after the resolved payload returns

## 3. Bug Approval Write Closure

- [x] 3.1 Extend backend or app integration coverage to prove bug create persistence through the approval-gated path
- [x] 3.2 Add frontend integration coverage for bug list render -> create proposal -> approval -> visible canonical bug record

## 4. Other PMO Protocol Read Coverage

- [x] 4.1 Add frontend or local smoke coverage for task protocol render through the real web-to-Go path
- [x] 4.2 Add frontend or local smoke coverage for milestone protocol render through the real web-to-Go path
- [x] 4.3 Add frontend or local smoke coverage for risk protocol render through the real web-to-Go path
- [x] 4.4 Add frontend or local smoke coverage for issue protocol render through the real web-to-Go path

## 5. Advanced Requirement Interactions

- [x] 5.1 Add integration coverage for requirement gantt reschedule persistence and refreshed payload state
- [x] 5.2 Add integration coverage for requirement kanban transition persistence and refreshed payload state

## 6. Execution And Evidence

- [x] 6.1 Run the targeted backend and frontend integration suites serially so local API port ownership does not invalidate evidence
- [x] 6.2 Record executed scenarios, exact commands, and any deferred closure cases back into this change before archive
