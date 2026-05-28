## 1. OpenSpec

- [x] 1.1 Record the PMO database refactor as a new OpenSpec change
- [x] 1.2 Document the normalized schema target and compatibility strategy

## 2. Schema

- [x] 2.1 Remove the old physical demo tables from the migration
- [x] 2.2 Create normalized PMO master, governance, finance, collaboration, and audit tables
- [x] 2.3 Add auth-ready user, role, and permission tables
- [x] 2.4 Replace JSON relationship storage with link tables

## 3. Compatibility

- [x] 3.1 Add compatibility views for the current repository read models
- [x] 3.2 Add the legacy bug insert bridge needed by the current write path

## 4. Seed and Verification

- [x] 4.1 Rewrite seed logic to populate normalized tables directly
- [x] 4.2 Update database-focused tests to validate the new schema path
- [x] 4.3 Rebuild the committed SQLite demo database from migration plus seed
