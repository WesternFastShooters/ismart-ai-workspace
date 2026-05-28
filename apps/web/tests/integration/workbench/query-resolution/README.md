# Query Resolution Frontend Integration Tests

This directory is reserved for frontend integration coverage of the workbench query-resolution chain.

Primary scenarios:

- candidate schema resolves and mounts
- repair retry resolves and mounts
- fallback retry resolves and mounts
- retry exhaustion suppresses widget mount
- follow-up requery resolves before patching

Prefer placing Vitest integration cases here when they exercise the API-facing resolver and visible render behavior together instead of isolated pure logic.
