---
id: DEC-035
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-008]
decided: 2026-12-19 by Peter
---
# DEC-035: The page shows what its database says, and nothing else

A click on the page only writes to the database. The database then tells the page, and the page draws that. So a change that a person makes and one that Claude makes reach the page in the same way, and the page never shows something that the database doesn't have.

Peter asked for this flow. It costs no time: the database hands a write back to its own page within a few milliseconds, marked as on its way, and takes it back when the server refuses it. It also keeps changes in the order they were made (RES-008).

## Considered options

- The page keeps its own copy of a change until it is saved: what it did before. It is a second place that can be wrong, and it needed code to queue writes and to take a change back, which the database does by itself.

## Consequences

- The page knows only which writes are on their way, for the spinner, and whether one failed or takes long.
