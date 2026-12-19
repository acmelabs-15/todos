---
id: DEC-001
status: superseded by DEC-032
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-001]
decided: 2026-12-18 by Peter
---
# DEC-001: The doc is the source of truth, and a tick reaches it through a background run

A list is two artifacts: a doc for agents and a page for people. The doc holds the truth, and a tick on the page must reach it without a request to Claude. A page cannot edit a doc that exists, so it saves the tick and starts a background Claude run that edits the doc.

## Considered options

- **Sync only when a session opens the list.** Costs nothing extra, but the doc is behind until then.
- **Make the page the source of truth.** Never behind, but an agent that edits the doc would be overruled.
- **A Sync button.** Fewer runs, but the person has to remember it.

## Consequences

- Each batch of ticks uses one background run from the person's plan.
- Each list has its own sync task in the person's account, with no schedule.
- When a run fails, the ticks stay saved, and the next run or session applies them.
