---
id: DEC-008
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-008: Each to-do has a detail view, and the list has three views

Opening a to-do shows everything about it: its facts, its steps as the design system's stepper, its details (DEC-016), its history, what blocks it and what it blocks. Each of those to-dos is a link to its own detail, so a person can follow a chain.

No button leads back to the to-do before. It stands in the other section: a to-do that was opened from Blocked by has the one before under Blocks. The browser's own Back works too.

Peter asked for the detail, the links and the stepper, and left the other views open. The views are Order, which is the cards of DEC-007; Map, which draws what blocks what with the design system's flow diagram; and Dates, which groups the cards by due date. DEC-020 gives them other names, and replaces Dates with a way to sort.

## Considered options

- Show every step on the card, behind a button: it repeats the detail, and makes the cards jump. DEC-011 chose it later, because the steps start closed.
- A page for each to-do: it leaves the list, and a drawer keeps it in sight.
- A board with a column for each status: the status follows from the steps, so nobody could move a card. DEC-012 chose it later, and since DEC-042 a card can be moved.
