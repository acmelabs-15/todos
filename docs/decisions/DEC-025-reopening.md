---
id: DEC-025
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: [RES-001]
decided: 2026-12-18 by Peter
---
# DEC-025: Opening a to-do again asks about what waits for it, and Claude suggests

A done to-do can be opened again. When it has several steps, a dialog asks which step to go back to. When other to-dos wait for it and somebody has worked on them, the dialog lists those, also the done ones, with their progress. Each has a Reset steps switch, which starts off. Switching one on lists what waits for that one under it.

What waits for an open to-do is Blocked again by itself, and keeps the steps that are done. One that is done stays done, unless its switch is on.

The page also leaves a `review` for the sync run, with the IDs of everything that waits. After it has brought the changes into the doc, the run reads those to-dos and their History, and writes what a person should check as a `Suggestion` fact. The page shows it over the list and in the detail view, where it can be dismissed. An agent that opens the list later finds it too, and brings it up.

## Considered options

- Reset everything that waits: the steps may still be right, and only the person knows.
- Let the run change the to-dos itself: it sees that something was opened again and not why, so it would guess.
- Ask the person what changed: Peter left it out, because the History has to be enough.

## Consequences

- The page now sends more than ticks of steps. A change is `{id, fact, value, at}` in the `changes` collection, for `done`, `started`, `priority`, `suggestion` or `review`.
