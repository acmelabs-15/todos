---
id: DEC-028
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
# DEC-028: A person can change blockers on the page

The status menu has "Blocked…". It opens a dialog that asks what blocks the to-do. A person searches the to-dos in a combobox, and each one they pick joins a table under it. Save makes them the blockers of the to-do, and its status follows from that as before. On a to-do that is blocked already, the same choice opens the dialog with its blockers.

The search offers only what can block the to-do. One that is done holds up nothing, and one that waits for this to-do would close a circle.

The dialog and the Blocked by and Blocks sections of the detail view show to-dos in the same table. Its columns are the name, which opens the detail view, the priority and the status, which are the same menus as on a card, and a button that removes the row. A long name is cut with an ellipsis, so that each row has one line. In the detail view that button asks first. There a click changes the list at once, and in the dialog nothing changes before Save.

Removing a blocker takes it from the to-do and from its steps. The change is a `blockedBy` with the IDs that are left, for the to-do and for each step that had it.

Peter asked for each of these.

## Considered options

- A status that a person sets without saying why: the list could not say what it waits for, and nothing would ever take it back.

## Consequences

- Something outside the list, such as an order, stands in the same table without a menu. A person can remove it there, which Peter asked for, and only Claude adds one.
- A to-do that is done has to be opened again before it can be blocked.
