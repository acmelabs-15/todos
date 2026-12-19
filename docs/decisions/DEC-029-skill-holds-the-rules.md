---
id: DEC-029
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-029: The skill holds the format and the rules, and the list only its to-dos

`SKILL.md` says how to change a list, and its `references/list-format.md` how it is written. The database keeps what is true for one list only: its time zone, its categories, its tags, its to-dos with their History, and the backups.

The doc that a list used to have opened with the format and the rules. Peter asked whether they belong in the skill. Each doc had its own copy from the day it was made, so a better rule never reached the lists that existed.

## Considered options

- Keep them with the list, for an agent that can't get the skill: the copy goes out of date by itself. The notice says the little that such an agent needs for one change (DEC-002).
- Put the format into `SKILL.md` too: it is more than 100 lines, the point where the skill anatomy asks for a file of its own, and a run that answers a question doesn't need it.

## Consequences

- Tests read the example and the writes in that reference with the page's own reader, so they can't drift apart.
