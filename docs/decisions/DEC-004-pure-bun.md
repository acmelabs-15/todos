---
id: DEC-004
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-004: Everything is written for Bun

Every script in this repository, and every script the skill installs, is TypeScript that Bun runs, using Bun's own APIs. There is no Node fallback and no shell wrapper. An agent that installs the skill needs Bun first, and `SKILL.md` says so.

The skill anatomy asks for `#!/bin/bash` scripts. This decision replaces that one line; the rest of its script rules still hold: messages go to stderr, JSON goes to stdout, and a failure exits with a code that is not zero.
