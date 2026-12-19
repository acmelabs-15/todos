---
id: DEC-006
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-006: The page shows when it loads and saves

The page uses the design system's skeletons in the shape of the list while it loads, and a spinner on a step's button while its change is saved. A message says when a change was not saved, or takes longer than 10 seconds. The person always sees that something is happening, and nothing jumps when the content arrives.
