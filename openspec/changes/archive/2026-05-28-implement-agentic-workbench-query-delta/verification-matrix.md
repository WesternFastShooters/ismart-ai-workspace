# Frontend Protocol Renderer Verification Matrix

This matrix defines the planned high-density frontend verification surface for protocol-driven containers.

The goal is not a single sample per container.

The goal is to cover enough legal schema/data/interaction permutations that container correctness is validated independently from any one requirement-shaped payload.

## Coverage Target

| Area | Planned Scenario Count |
| --- | ---: |
| `data-grid/v1` render matrix | 96 |
| `data-grid/v1` interaction matrix | 72 |
| tree-grid style render matrix | 42 |
| `gantt/v1` render matrix | 36 |
| `gantt/v1` interaction matrix | 18 |
| `kanban/v1` render matrix | 42 |
| `kanban/v1` interaction matrix | 18 |
| chart render matrix | 84 |
| cross-container refresh and requery matrix | 24 |
| **Total planned scenarios** | **432** |

## Data Grid Render Matrix

### Axes

- Column count: `1`, `2`, `4`, `8`
- Column order: canonical, reordered
- Row count: `0`, `1`, `5`
- Value profile: short text, mixed primitive, sparse/null, long text

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| DG-R-001..024 | 24 | `1/2/4/8 columns * 2 orders * 3 row-count tiers` |
| DG-R-025..048 | 24 | same matrix with mixed `string/integer/date/enum` payloads |
| DG-R-049..072 | 24 | same matrix with sparse/null-heavy payloads |
| DG-R-073..096 | 24 | same matrix with long-text and wide-cell payloads |

### Explicit Render Cases

| ID | Scenario |
| --- | --- |
| DG-R-001 | 1 column, canonical order, 0 rows, short text schema |
| DG-R-002 | 1 column, canonical order, 1 row, short text schema |
| DG-R-003 | 1 column, canonical order, 5 rows, short text schema |
| DG-R-004 | 1 column, reordered order, 0 rows, short text schema |
| DG-R-005 | 1 column, reordered order, 1 row, short text schema |
| DG-R-006 | 1 column, reordered order, 5 rows, short text schema |
| DG-R-007 | 2 columns, canonical order, 0 rows, short text schema |
| DG-R-008 | 2 columns, canonical order, 1 row, short text schema |
| DG-R-009 | 2 columns, canonical order, 5 rows, short text schema |
| DG-R-010 | 2 columns, reordered order, 0 rows, short text schema |
| DG-R-011 | 2 columns, reordered order, 1 row, short text schema |
| DG-R-012 | 2 columns, reordered order, 5 rows, short text schema |
| DG-R-013 | 4 columns, canonical order, 0 rows, short text schema |
| DG-R-014 | 4 columns, canonical order, 1 row, short text schema |
| DG-R-015 | 4 columns, canonical order, 5 rows, short text schema |
| DG-R-016 | 4 columns, reordered order, 0 rows, short text schema |
| DG-R-017 | 4 columns, reordered order, 1 row, short text schema |
| DG-R-018 | 4 columns, reordered order, 5 rows, short text schema |
| DG-R-019 | 8 columns, canonical order, 0 rows, short text schema |
| DG-R-020 | 8 columns, canonical order, 1 row, short text schema |
| DG-R-021 | 8 columns, canonical order, 5 rows, short text schema |
| DG-R-022 | 8 columns, reordered order, 0 rows, short text schema |
| DG-R-023 | 8 columns, reordered order, 1 row, short text schema |
| DG-R-024 | 8 columns, reordered order, 5 rows, short text schema |
| DG-R-025 | 1 column, canonical order, 0 rows, mixed primitive schema |
| DG-R-026 | 1 column, canonical order, 1 row, mixed primitive schema |
| DG-R-027 | 1 column, canonical order, 5 rows, mixed primitive schema |
| DG-R-028 | 1 column, reordered order, 0 rows, mixed primitive schema |
| DG-R-029 | 1 column, reordered order, 1 row, mixed primitive schema |
| DG-R-030 | 1 column, reordered order, 5 rows, mixed primitive schema |
| DG-R-031 | 2 columns, canonical order, 0 rows, mixed primitive schema |
| DG-R-032 | 2 columns, canonical order, 1 row, mixed primitive schema |
| DG-R-033 | 2 columns, canonical order, 5 rows, mixed primitive schema |
| DG-R-034 | 2 columns, reordered order, 0 rows, mixed primitive schema |
| DG-R-035 | 2 columns, reordered order, 1 row, mixed primitive schema |
| DG-R-036 | 2 columns, reordered order, 5 rows, mixed primitive schema |
| DG-R-037 | 4 columns, canonical order, 0 rows, mixed primitive schema |
| DG-R-038 | 4 columns, canonical order, 1 row, mixed primitive schema |
| DG-R-039 | 4 columns, canonical order, 5 rows, mixed primitive schema |
| DG-R-040 | 4 columns, reordered order, 0 rows, mixed primitive schema |
| DG-R-041 | 4 columns, reordered order, 1 row, mixed primitive schema |
| DG-R-042 | 4 columns, reordered order, 5 rows, mixed primitive schema |
| DG-R-043 | 8 columns, canonical order, 0 rows, mixed primitive schema |
| DG-R-044 | 8 columns, canonical order, 1 row, mixed primitive schema |
| DG-R-045 | 8 columns, canonical order, 5 rows, mixed primitive schema |
| DG-R-046 | 8 columns, reordered order, 0 rows, mixed primitive schema |
| DG-R-047 | 8 columns, reordered order, 1 row, mixed primitive schema |
| DG-R-048 | 8 columns, reordered order, 5 rows, mixed primitive schema |
| DG-R-049 | 1 column, canonical order, 0 rows, sparse/null schema |
| DG-R-050 | 1 column, canonical order, 1 row, sparse/null schema |
| DG-R-051 | 1 column, canonical order, 5 rows, sparse/null schema |
| DG-R-052 | 1 column, reordered order, 0 rows, sparse/null schema |
| DG-R-053 | 1 column, reordered order, 1 row, sparse/null schema |
| DG-R-054 | 1 column, reordered order, 5 rows, sparse/null schema |
| DG-R-055 | 2 columns, canonical order, 0 rows, sparse/null schema |
| DG-R-056 | 2 columns, canonical order, 1 row, sparse/null schema |
| DG-R-057 | 2 columns, canonical order, 5 rows, sparse/null schema |
| DG-R-058 | 2 columns, reordered order, 0 rows, sparse/null schema |
| DG-R-059 | 2 columns, reordered order, 1 row, sparse/null schema |
| DG-R-060 | 2 columns, reordered order, 5 rows, sparse/null schema |
| DG-R-061 | 4 columns, canonical order, 0 rows, sparse/null schema |
| DG-R-062 | 4 columns, canonical order, 1 row, sparse/null schema |
| DG-R-063 | 4 columns, canonical order, 5 rows, sparse/null schema |
| DG-R-064 | 4 columns, reordered order, 0 rows, sparse/null schema |
| DG-R-065 | 4 columns, reordered order, 1 row, sparse/null schema |
| DG-R-066 | 4 columns, reordered order, 5 rows, sparse/null schema |
| DG-R-067 | 8 columns, canonical order, 0 rows, sparse/null schema |
| DG-R-068 | 8 columns, canonical order, 1 row, sparse/null schema |
| DG-R-069 | 8 columns, canonical order, 5 rows, sparse/null schema |
| DG-R-070 | 8 columns, reordered order, 0 rows, sparse/null schema |
| DG-R-071 | 8 columns, reordered order, 1 row, sparse/null schema |
| DG-R-072 | 8 columns, reordered order, 5 rows, sparse/null schema |
| DG-R-073 | 1 column, canonical order, 0 rows, long-text schema |
| DG-R-074 | 1 column, canonical order, 1 row, long-text schema |
| DG-R-075 | 1 column, canonical order, 5 rows, long-text schema |
| DG-R-076 | 1 column, reordered order, 0 rows, long-text schema |
| DG-R-077 | 1 column, reordered order, 1 row, long-text schema |
| DG-R-078 | 1 column, reordered order, 5 rows, long-text schema |
| DG-R-079 | 2 columns, canonical order, 0 rows, long-text schema |
| DG-R-080 | 2 columns, canonical order, 1 row, long-text schema |
| DG-R-081 | 2 columns, canonical order, 5 rows, long-text schema |
| DG-R-082 | 2 columns, reordered order, 0 rows, long-text schema |
| DG-R-083 | 2 columns, reordered order, 1 row, long-text schema |
| DG-R-084 | 2 columns, reordered order, 5 rows, long-text schema |
| DG-R-085 | 4 columns, canonical order, 0 rows, long-text schema |
| DG-R-086 | 4 columns, canonical order, 1 row, long-text schema |
| DG-R-087 | 4 columns, canonical order, 5 rows, long-text schema |
| DG-R-088 | 4 columns, reordered order, 0 rows, long-text schema |
| DG-R-089 | 4 columns, reordered order, 1 row, long-text schema |
| DG-R-090 | 4 columns, reordered order, 5 rows, long-text schema |
| DG-R-091 | 8 columns, canonical order, 0 rows, long-text schema |
| DG-R-092 | 8 columns, canonical order, 1 row, long-text schema |
| DG-R-093 | 8 columns, canonical order, 5 rows, long-text schema |
| DG-R-094 | 8 columns, reordered order, 0 rows, long-text schema |
| DG-R-095 | 8 columns, reordered order, 1 row, long-text schema |
| DG-R-096 | 8 columns, reordered order, 5 rows, long-text schema |

## Data Grid Interaction Matrix

### Axes

- Edited field type: text, integer, date, enum
- Visible column position: first, middle, last
- Row density: single-row, multi-row
- Refresh path: `requery`, `replace_slice`, no-op preview rejection

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| DG-I-001..024 | 24 | `4 field types * 3 positions * 2 row densities` |
| DG-I-025..048 | 24 | same matrix with `requery` refresh |
| DG-I-049..072 | 24 | same matrix with `replace_slice` refresh |

## Tree Render Matrix

### Axes

- Root count: `0`, `1`, `3`
- Depth: `0`, `1`, `3`, `5`
- Shape: balanced, wide, sparse, orphan-normalized
- Input order: parent-first, child-first

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| TREE-R-001..024 | 24 | `3 roots * 4 depths * 2 input orders` |
| TREE-R-025..042 | 18 | wide/sparse/orphan variants across representative depths |

## Gantt Render Matrix

### Axes

- Item count: `0`, `1`, `5`
- Ordering: sorted, unsorted
- Date profile: normal, same-day, overlapping, sparse
- Progress profile: `0`, mixed, `100`

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| GANTT-R-001..024 | 24 | `3 item tiers * 2 orders * 4 date profiles` |
| GANTT-R-025..036 | 12 | progress-profile overlays on representative payloads |

## Gantt Interaction Matrix

### Axes

- Edited handle: start date, end date, both-equivalent
- Item position: first, middle, last
- Refresh path: `requery`, `replace_slice`, conflict rejection

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| GANTT-I-001..018 | 18 | `3 handles * 3 positions * 2 accepted refresh paths`, plus conflict samples |

## Kanban Render Matrix

### Axes

- Lane count: `1`, `3`, `5`
- Card distribution: all-empty, single-card, balanced, skewed
- Priority mix: mono, mixed
- Status mapping: canonical, custom labels

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| KANBAN-R-001..024 | 24 | `3 lane tiers * 4 distributions * 2 priority mixes` |
| KANBAN-R-025..042 | 18 | custom-label and sparse-lane variants |

## Kanban Interaction Matrix

### Axes

- Source lane position: first, middle, last
- Destination lane position: first, middle, last
- Card density: single-card lane, crowded lane

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| KANBAN-I-001..018 | 18 | representative cross-lane transitions plus no-op and conflict cases |

## Chart Render Matrix

### Axes

- Chart type: `line`, `column`, `pie`
- Point count: `0`, `1`, `2`, `8`
- Value profile: positive, zero-heavy, negative-mixed, skewed
- Label profile: unique, repeated, long labels, unicode-heavy

### Scenario Families

| Family | Count | Formula |
| --- | ---: | --- |
| CHART-R-001..048 | 48 | `3 chart types * 4 point tiers * 4 value profiles` |
| CHART-R-049..084 | 36 | `3 chart types * 4 label profiles * representative point tiers` |

## Cross-Container Refresh Matrix

### Scenario Families

| ID Range | Count | Scenario |
| --- | ---: | --- |
| XREF-001..008 | 8 | `data-grid/gantt/kanban` execute -> `requery` with preserved `querySchemaId` |
| XREF-009..016 | 8 | `data-grid/gantt/kanban` execute -> `replace_slice` with updated payload |
| XREF-017..024 | 8 | preview rejection, execute conflict, and stale-version replay cases |

## Implementation Guidance

- Implement these as parameterized factories, not hand-written one-test-per-row files.
- Each scenario family should map to generator helpers under frontend test utilities.
- Count a scenario as covered only when the resulting assertion checks both rendering stability and the container-specific invariant that matters for that family.
- Keep scenario IDs stable so OpenSpec tasks, flaky-test triage, and CI reporting can refer to exact matrix items.
