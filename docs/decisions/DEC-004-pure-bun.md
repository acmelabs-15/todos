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

Every script in this repository, and every script the skill installs, is TypeScript that Bun runs, using Bun's own APIs. There is no Node fallback and no shell wrapper. Everything that an agent does with the script needs Bun. Without it, an agent can still change a to-do by hand and answer a question, as `SKILL.md` says.

The skill anatomy asks for `#!/bin/bash` scripts with `set -e`, named by a path that ends in `.sh`. This decision replaces those three lines. An error that nothing handles ends the script with exit code 2, which does the work of `set -e`. The rest of its script rules hold: messages go to stderr and JSON goes to stdout. No script makes a temporary file, so none needs a cleanup trap.
