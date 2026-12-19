---
id: DEC-010
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-010: Records change together with the code

When the work changes direction, everything that describes it changes in the same commit: the spec, the plan and its tasks, the research, the decisions, the glossary, `README.md` and `AGENTS.md`. Peter asked for this after the records had fallen behind the page. The spec changes first, then the code.
