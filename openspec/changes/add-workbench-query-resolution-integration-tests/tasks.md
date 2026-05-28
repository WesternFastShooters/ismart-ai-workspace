## 1. Verification Contract

- [x] 1.1 Review the existing query-resolution tests and map them against `verification-matrix.md` to identify uncovered integration scenarios
- [x] 1.2 Update any spec or wiki references needed so the required frontend/backend test locations for query-resolution integration are discoverable

## 2. Backend Integration Coverage

- [x] 2.1 Add or extend Go router integration tests for legal requirement query schemas that return resolved `data-grid/v1` payloads from seeded SQLite data
- [x] 2.2 Add Go router integration tests for illegal field, illegal sort, and unsupported renderer or entity combinations that must return machine-readable invalid-schema responses
- [x] 2.3 Assert in backend integration tests that compiled projection order, sorting, and filtering semantics match the submitted canonical schema

## 3. Frontend Integration Coverage

- [x] 3.1 Add frontend integration coverage for first-pass query resolution that mounts a resolved protocol widget only after data is returned
- [x] 3.2 Add frontend integration coverage for repair-retry success where the first query fails and the repaired schema mounts successfully
- [x] 3.3 Add frontend integration coverage for fallback success where candidate and repair fail but the canonical fallback schema resolves
- [x] 3.4 Add frontend integration coverage for retry exhaustion where no widget mounts and the failure path remains controlled
- [x] 3.5 Add frontend integration coverage for follow-up requery paths such as add-column refreshes that must re-resolve before patching the visible widget

## 4. Cross-Layer Smoke

- [x] 4.1 Decide whether the local full-chain smoke case will live in existing app integration tests or Playwright and document that choice in the change
- [ ] 4.2 Implement at least one full-chain smoke case for legal resolution and one for controlled suppression through the local web-to-Go path

## 5. Execution And Documentation

- [x] 5.1 Run the targeted frontend and backend integration suites for the added query-resolution coverage
- [x] 5.2 Record the executed scenarios and any still-deferred cases back into this change’s verification notes before archiving
