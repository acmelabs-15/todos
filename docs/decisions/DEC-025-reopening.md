---
id: DEC-025
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: [RES-008]
decided: 2026-12-18 by Peter
---
# DEC-025: Opening a to-do again asks about what it blocks, and Claude suggests

A done to-do can be opened again. When it has steps and goes back to In progress or Blocked, a dialog asks which step to go back to. To do takes every step back. When it blocks other to-dos and somebody has worked on them, the dialog lists those, also the done ones, with their progress. Each one that somebody worked on has a switch, Reset steps, which starts off. Switching one on lists what that one blocks under it.

What an open to-do blocks is Blocked again by itself, and keeps the steps that are done. One that is done stays done, unless its switch is on.

The page also leaves a `review` on the to-do, with the IDs of everything that it blocks. The next chat that works on the list reads those to-dos and their History, tells the person what to check, and clears it. When nobody is there to answer, an agent writes a `suggestion` instead. The page shows it over the list and in the detail view, where it can be dismissed.

## Considered options

- Reset everything that it blocks: the steps may still be right, and only the person knows.
- Let Claude change the to-dos itself: it sees that something was opened again and not why, so it would guess.
- Ask the person what changed: Peter left it out, because the History has to be enough.
- Let the page ask Claude at once: claude.ai asks for a permission the first time, and Peter wants none.

## Consequences

- What to check comes when Claude next works on the list, and no longer within a minute.
- A `review` has no place in a History entry, because it is a note for Claude and not a change.
