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

The search offers only what can block the to-do. One that is done holds up nothing, and one that this to-do blocks would close a circle.

The dialog and the Blocked by and Blocks sections of the detail view show to-dos in the same table. Its columns are the name, which opens the detail view, the priority and the status, which are the same menus as on a card, and a button that removes the row. A long name is cut with an ellipsis, so that each row has one line. In the detail view that button asks first. There a click changes the list at once, and in the dialog nothing changes before Save.

**From both ends.** The head of Blocked by and the one of Blocks have a button that opens this dialog, for what blocks the to-do or for what it blocks. Both sections are there also without a to-do, closed like the others, and say inside that there is none, with the same button. For Blocks the search offers the to-dos that can wait for this one. What a person picks there gets this to-do as a blocker, and all of it is one action. Only a to-do that is done has no such button. At first only the status menu opened the dialog, and an empty section was hidden, so nobody could say from a to-do what it holds up.

Removing a blocker takes it from the to-do and from its steps. The change is a `blockedBy` with the IDs that are left, for the to-do and for each step that had it.

**One open blocker is enough.** A to-do is Blocked as long as any to-do that blocks it, or one of its steps, is open, whatever the status of that other one. So it can't go to In progress. Its steps that nothing blocks can still be completed, and it stays Blocked while they are. At first it was Blocked only when nothing on it could be done. Then a to-do with a blocker in its detail view could be dragged to In progress, and nothing on the card said why.

Peter asked for each of these.

## Considered options

- A status that a person sets without saying why: the list could not say what it waits for, and nothing would ever take it back.
- Blocked only when no step is free: it says what a person can work on, but Blocked by and the status then tell two stories, and only a look at the steps explains it.

## Consequences

- A to-do that is done has to be opened again before it can be blocked.
