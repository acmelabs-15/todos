---
id: DEC-039
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-039: Every blocker is a to-do

Something outside the list, such as an order or a reply, gets a to-do of its own, and blocks others like any to-do. Its link stands in its Links. There is no external blocker any more. This replaces DEC-017.

Peter found that an external blocker makes little sense when a to-do can do the same. As a to-do it has a status, a due date for the day it is expected, a history, and one place when it holds up several others. It is done when it is settled, where an external blocker had to be taken away.

Its title says what the person does about it, such as "Check that the soil arrived". So it is never something in the list that nobody can act on.

With this, a to-do is never "waiting". It is blocked by to-dos, and it blocks to-dos. The page and the skill use no other words for it.

## Considered options

- **External blockers with a button to remove them.** Built for a day. They still had no date, no status and no history of their own, and the same order stood in each to-do that needed it.
- **A mark on a to-do that says somebody else has the next move.** It brings back the status Waiting, which nobody could tell from Blocked. The title and the due date say enough.

## Consequences

- A list gets longer by the things that it waits for.
- The map needs no second kind of node, and "what's next" has no blocker that it can't look up.
