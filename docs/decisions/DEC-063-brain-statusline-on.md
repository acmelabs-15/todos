---
id: DEC-063
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-063: The Brain statusline is on in this repository

`.claude/settings.json` turns the Brain statusline on, so everyone who works on this repository in a terminal with brain installed gets it, and not only Peter's checkout. The statusline needs its font and a terminal set up for it, or it shows wrong glyphs; brain's setup skill sets up both when a person asks it to "set up the statusline". It is about how people work on the repository, so it belongs to no spec; the records check names it in its list of such decisions.

## Considered options

- The switch in Peter's checkout only: each contributor would have to turn it on again.
