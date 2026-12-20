---
id: DEC-056
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-056: The JSON export of every to-do can become the same list again

Exported with every to-do, the JSON file holds all that the database has about the list. The script's `read` turns it into a list again, and that list gives the same database: the same IDs, steps, order, entries and times. There is no third format for a backup.

When the person leaves a to-do out, the file says so with `"isWhole": false`. Then `read` says on stderr that the file can't bring back the whole list.

The CSV file can't be whole. It has the columns of Jira (DEC-051), and those have no place for the History, a suggestion or the list's own categories. It is for Jira and spreadsheets.

## Considered options

- A third format, "Full backup": the JSON file had nearly everything already, so two files would say almost the same.
- More columns in the CSV file: Jira asks about each column it doesn't know, and a History in a cell is hard to read.

## Consequences

- A test exports the sample, reads it back and compares the two databases, so a new fact can't be forgotten in the file.
- With this file, a list can come back even when its page was deleted, with the backups in it (DEC-057).
