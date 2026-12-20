---
id: DEC-051
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-001#01
evidence: [RES-011]
decided: 2026-12-19 by Peter
---
# DEC-051: The skill imports from other trackers, and the page exports a CSV or a JSON file

A to-do is much like a task elsewhere: it has a status, a priority, steps, and what blocks it. So a list can start from something that exists, and can go on somewhere else.

- **Import:** the skill says how to make a new list from Jira, GitHub issues, a brain spec and a brain idea. It also has general guidance for a source that is like one of them.
- **Export:** a person exports the list by hand. The CSV file has the form that Jira takes. Peter wanted a JSON file beside it.

Peter decided this. The work stops there. A sync that changes the tracker itself is an idea for later (IDEA-003).

## Considered options

- Sync with the tracker, automatically or with a button: Peter talked it through and found it out of scope. All he wanted was an export.
- A form of our own for the file: Jira could not read it without work by hand.
- A format of its own for a backup: the JSON file holds all of the list, so it is one (DEC-056).
