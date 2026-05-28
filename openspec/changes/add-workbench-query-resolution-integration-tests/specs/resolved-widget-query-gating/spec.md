## ADDED Requirements

### Requirement: Query-gated widgets SHALL have integration coverage for every terminal resolution outcome
The project SHALL verify the resolved-widget gate with automated integration scenarios that cover successful first-pass resolution, repair-retry success, fallback success, and retry-exhaustion suppression.

#### Scenario: First-pass resolution mounts the widget
- **WHEN** a candidate protocol widget schema is legal on the first backend attempt
- **THEN** integration coverage proves that the widget becomes visible only after the resolved slice payload is returned

#### Scenario: Repair retry mounts the widget
- **WHEN** the first backend attempt fails with structured invalid-schema feedback but a repaired candidate is legal
- **THEN** integration coverage proves that the widget mounts from the repaired payload and not from the failed candidate

#### Scenario: Fallback retry mounts the minimal widget
- **WHEN** both the original candidate and repaired candidate fail but the block-family fallback schema succeeds
- **THEN** integration coverage proves that the runtime mounts the resolved fallback payload and keeps renderer legality intact

#### Scenario: Retry exhaustion suppresses visibility
- **WHEN** no attempt in the bounded retry budget resolves successfully
- **THEN** integration coverage proves that the widget remains suppressed and no empty shell appears in the visible workbench
