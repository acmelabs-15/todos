---
id: DEC-033
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: [RES-008]
decided: 2026-12-18 by Peter
---
# DEC-033: A change and its History entry are one write

Each to-do is one document, and it holds its own History. A change writes the new value and its History entry into that document in one go, so one can't be there without the other:

```json
{
  "priority": "P0",
  "steps": { "T-001.1": { "done": true } },
  "history": {
    "2030-03-29T10:30:00Z": {
      "by": "Claude",
      "changed": { "T-001": { "priority": ["P2", "P0"] }, "T-001.1": { "done": [false, true] } }
    }
  }
}
```

DEC-040 says what stands in an entry.

Steps stand under their IDs and History under its time, because a write merges what has a name and replaces a list as a whole. So a change names only what it changes, and two people who change different things at the same moment both keep their change. Each step has an `order`, because the database sorts names by itself.

The page had no way to write two documents together. With History apart, a lost connection between the two writes would leave a change that nobody can explain.

## Considered options

- One document for each History entry: it fits a log, but it is a second write, and the page would have to read thousands of them when it opens.
- One document for all of History, with the older rows folded in: what the page did before. It stopped at 500 rows, and every write sent all of them.
- Steps as a list: easier to read, but completing one step sends all of them, and a step that someone else completed at the same moment is open again.

## Consequences

- The page shows all of it (DEC-018), because it reads every to-do anyway.
- History has no limit of its own. A document holds 256 KiB, which is about 2,000 entries for each to-do.
- A change to the list itself, such as a new tag, has its entry in `meta/list` in the same way.
- An entry has a time and not only a date, so the order within a day is right.
- Claude's script puts the write together and adds a backup beside it (DEC-057, DEC-059).
- An agent has to read a to-do before it writes it, because the database asks for the version. That stops it from writing over a change it has not seen.
