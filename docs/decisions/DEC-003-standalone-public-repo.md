---
id: DEC-003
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
# DEC-003: The skill has its own public repository, installable from its link

The skill lives in [`acmelabs-15/todos`](https://github.com/acmelabs-15/todos), a public repository of its own, not inside brain. Someone can point Claude Code at the link and have the agent install it. In the Claude app the agent gives them the steps, because only the person can add a plugin there. The repository is built with the brain plugin's lifecycle and keeps brain's records.
