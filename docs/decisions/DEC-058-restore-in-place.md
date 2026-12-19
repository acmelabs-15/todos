---
id: DEC-058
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
# DEC-058: A damaged list is restored in its own page

A list that was damaged comes back in the same page, so its address, its sharing and every link to it stay. Claude writes the newest right version of each damaged to-do back from `backups`, and then does again what it was trying to do. Only a page that was deleted gets a new one, with a new address.

- Only what is damaged or gone is restored. Good changes to other to-dos since then stay.
- When the list itself lost a category or a tag, every to-do that has it looks damaged. Then the list comes back, and those to-dos stay as they are.
- Claude doesn't ask for the file: the backups are in the database.
- When a change that the person made is in the damaged to-do and not in its backup, Claude tells them what it was and asks first. The other to-dos don't wait for that answer.
- Each to-do is judged by itself, and comes back in its newest version that is right. What it names in another one, such as a category or a blocker, never costs it a version. When that other one can't come back either, both are named, and Claude asks what to do.
- What is wrong between two of them can come from a change without an entry. Then the one with that change goes back to its newest version, and a to-do with an entry for it stays.
- A person can also ask for an earlier version of a to-do that is not damaged.

The script's `restore` works this out, and prints what comes back, what would be lost, and the writes. What would be lost is in two parts: `lost` has the actions that only the damaged to-do has, and `replaced` the values that changed without an entry. Somebody may have meant one of those, so Claude tells the person about them too.

## Considered options

- A new page from the backup: every link to the old one would show the damaged list.
- The whole list as it was at one moment: it would also take back what other people did well since.

## Consequences

- A restored to-do gets no History entry of its own, because it is the to-do as it was, with the History it had.
- The repairs in `list-format.md` are for what has no right backup, and for what names something that can't come back.
