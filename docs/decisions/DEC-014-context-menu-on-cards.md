---
id: DEC-014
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
# DEC-014: A right click on a to-do offers its actions

Peter asked for a context menu where it helps. A right click, or a long press, on a card or on a to-do of the board opens one that opens the detail, gives the to-do another status, and copies its ID and title for a message to Claude. At first it had "Mark as done" in place of the four statuses, which DEC-042 changed. It works on every to-do in all three views, and helps most in Status, for whoever can't drag a card.

Giving it another status and copying it each show a short message, and the first has an Undo, because a card can jump to another column.

A context menu is easy to miss, so nothing a person needs is only there: the detail view changes the status too, and shows the ID and the title to copy. It had a copy button at first, and Peter took it out. One menu serves the whole list, because one for each card would add a stop for the keyboard to every card. A link to another site keeps the browser's own menu.
