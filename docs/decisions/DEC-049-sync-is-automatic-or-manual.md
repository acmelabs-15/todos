---
id: DEC-049
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-001#07
evidence: [RES-012]
decided: 2026-12-19 by Peter
---
# DEC-049: Sync with another tracker is automatic or manual, and the page does it

A list that is connected to another tracker has a setting for its sync. With automatic, the tracker is updated when the list changes. With manual, the header has a sync button again, with an indicator. It opens a toggle tip with a button that starts the sync.

Peter decided this, and that the page's own code updates the tracker when it saves a change in its database. So nothing has to watch for a change, which is what no part of claude.ai can do for a chat (RES-010).

## Considered options

- One copy: whoever finishes a to-do has to finish the issue too, and putting the list back makes every issue a second time.
- Claude updates the tracker when asked, and the page never does: no change arrives there without a message to Claude.
- A scheduled task: changes arrive late, and each run uses Claude.
