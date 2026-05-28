# Query Resolution Backend Integration Tests

This directory is reserved for backend integration coverage of the workbench query-resolution chain.

Primary scenarios:

- legal `QuerySchema` compiles and returns resolved slice payloads
- invalid field, sort, or renderer combinations return structured repair data
- sorting and filtering semantics match the compiled constrained graph request

Prefer placing Go integration cases here when they need seeded SQLite data and real router or service wiring, rather than isolated compiler or validator unit coverage.
