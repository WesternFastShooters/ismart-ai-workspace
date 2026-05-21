## MODIFIED Requirements

### Requirement: The knowledge assistant SHALL support a deterministic synthetic corpus generation pipeline
The project SHALL provide a scriptable corpus generator that can produce at least 1000 knowledge-source documents for demo and retrieval scenarios without invoking an LLM once per output file.

#### Scenario: Bulk corpus generation produces mixed file types
- **WHEN** the knowledge corpus generation workflow runs from a clean checkout
- **THEN** it produces a deterministic corpus containing Markdown, Word-compatible, PowerPoint-compatible, Excel, image, and PDF files in the configured output directory

### Requirement: Synthetic corpus generation SHALL be template-driven and faker-backed
The bulk corpus workflow SHALL use structured fake-data generation plus reusable templates or renderers, and SHALL reserve hand-authored content only for a small anchor subset needed by key demos.

#### Scenario: High-volume corpus files are not individually AI-authored
- **WHEN** the project needs hundreds of additional PMO knowledge documents
- **THEN** the workflow expands them from structured fake records and format renderers instead of calling an LLM separately for each document

### Requirement: Generated corpus outputs SHALL be ingestable by the knowledge demo flow
The generator SHALL emit file metadata and path conventions that the backend knowledge dataset or indexing step can consume without manual remapping.

#### Scenario: Generated files can be registered for retrieval
- **WHEN** the corpus generator completes
- **THEN** the knowledge indexing step can map generated documents into the demo retrieval dataset using emitted metadata rather than manual file-by-file registration
