---
id: DEC-059
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-015]
decided: 2026-12-19 by Peter
---
# DEC-059: The script prepares a change of Claude with its entry and its backup

Claude names what should change, and the script's `change` prepares the rest: the old values, the entry with the time from the computer's clock, the backup, and the writes with their versions. It looks at the whole list as it would be afterwards, and refuses a change that breaks it. Until now Claude put all of that together by hand, from tables in `list-format.md`.

It also takes the rules that Claude had to remember. A to-do that is done completes its open steps. One that something still blocks is refused with the blocker's name, unless it is dropped. A revert takes the same code as the page. It is an action of its own, so `change` refuses other changes in the same object instead of leaving them out. A new to-do gets the number after the highest one in the list and in `backups`, because a to-do that is gone can still come back under its own.

## Considered options

- Claude writes the backup by hand: it would have to copy a whole to-do with its History for each change, and a slip there would be a wrong backup.
- A check after the write: the damage is already there, and the open page shows it.

## Consequences

- A change takes one step more than a write by hand. RES-015 has the times.
- Without Bun, such as in a chat that has no shell, an agent still writes by hand as `list-format.md` says. The page then makes the backup when it opens (DEC-057).
