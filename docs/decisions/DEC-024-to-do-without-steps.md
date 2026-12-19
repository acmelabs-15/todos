---
id: DEC-024
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-024: A to-do has no steps or at least two

A to-do that is one action needs no step that says the same thing again. It has a `done` of its own instead, which only counts without steps, so that a to-do can always be checked off, and never in two places that could differ. So a to-do has no steps or at least two: `check` names one that has a single step. Peter asked for this rule.

Status still follows from the facts (DEC-005). It needs one fact more: `started`. Without it, In progress on a to-do with no finished step would turn back into To do at once. It stands in the database only. The page shows the status, and Peter wants nothing else there.

## Considered options

- A hidden single step: the page would have to guess which steps are real.
- Write the status down: it would have to be kept right by hand with every step and blocker, which is what DEC-005 ended.
