---
id: DEC-054
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-054: Claude can make the same export as the page

Whatever the page can export, the skill can too, so a person can ask Claude for the file instead of pressing the button. The file is the same either way, so it is made by the same code.

Peter asked for it on 2026-12-19, for the sync as well. The page can't sync yet (IDEA-003), so there is nothing yet for the skill to match. When the page gets a sync, the skill gets it with it.

## Consequences

- The skill's script gets a command for the export, and `SKILL.md` says when to use it (task 47 of SPEC-001).
- In a voice call or on a phone, Claude can do the export where a saved file is hard to handle.
