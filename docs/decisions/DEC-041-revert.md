---
id: DEC-041
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-041: An action can be reverted from its History entry

Each entry that can still be reverted has a button at the end of its first line. It opens a dialog that says what goes back, what stays as it is and why, and which to-dos are blocked again. The old values come back as one new action.

- **All of the action goes back, also in other to-dos that it changed.** There is no switch for a step. A change that was reverted in part is hard to read later, and one click sets a step afterwards.
- **A to-do that this one blocks gets a switch when somebody worked on it.** It says whether that one starts over, and it starts off, because nothing of it belongs to the action. One without progress is only blocked again, so there is nothing to choose.
- **A to-do that blocks this one has no switch.** Reverting doesn't change it. But it can keep a step open: what is blocked now can't be done again.
- **The dialog follows the list.** Claude can change it while the dialog is open. What goes back is worked out again each time, and once more at the click.
- **What changed later stays.** A fact goes back only while it has the value that the action gave it. So a revert never takes a newer change away.
- **A category or a tag goes back only when the list has it after the revert.** So a new name for one can be reverted, because the list gets the old name back in the same action.
- **The revert is an entry of its own**, at the top, with a link to what it reverted. The old entry isn't rewritten. It shows Reverted, with a link back, because a newer entry names it. A revert can be reverted, and then the badge moves to it.

Undo in a message does the same without the dialog.

Peter asked for the button, the dialog, and for the revert to stand in the History. He had thought of a switch for everything that changes, and agreed to keep them for the to-dos where there is something to choose.

## Considered options

- **Go back to a moment, as a document's versions do.** It would take away every good change since.
- **A longer Undo.** It doesn't help with what one notices the next day.
- **The button on every entry, with a warning.** Most would do nothing, or something that nobody expects.

## Consequences

- Something that was added can't be reverted, because nothing is ever deleted. When an action added something and changed something else, the dialog says that the first stays.
- An action on the list itself has no button on the page. Claude can take it back.
- Claude reverts in the same way when somebody asks for it, also in a voice call. Its script uses the page's code for that (DEC-059).
