---
id: DEC-002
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
# DEC-002: Both artifacts tell an agent to load the skill first

An agent can open the doc or the page without knowing the skill exists. Each artifact carries a notice near its start: load the `todo` skill before any change. The doc also holds the full editing rules, so an agent that cannot load the skill still edits it correctly.
