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

Peter asked for a context menu where it helps. A right click, or a long press, on a card or on a to-do of the board opens one with three actions: open the detail, mark the to-do as done or open it again, and copy the to-do's ID and title for a message to Claude. It helps most on the board, where a card has no buttons.

Marking it as done and copying each show a short message, and the first has an Undo, because a card can jump to another column.

A context menu is easy to miss, so nothing a person needs is only there: the detail view changes the status too, and shows the ID and the title to copy. It had a copy button at first, and Peter took it out. One menu serves the whole list, because one for each card would add a stop for the keyboard to every card. A link to another site keeps the browser's own menu.
