---
id: DEC-057
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-008, RES-015]
decided: 2026-12-19 by Peter
---
# DEC-057: Whoever changes a to-do also backs it up in the same database

After each change, whoever made it saves the to-do again as a backup: the page for what a person does there, Claude for what it does. So it doesn't matter whether the page is open, and nothing is backed up twice.

The backups stand in the same database, in the collection `backups`. The document of a to-do there has its last three versions, each with everything that the to-do had right after a change. The list itself has one too, `backups/list`.

- **Claude** writes the change and its backup in one call, which the database takes as a whole or not at all.
- **The page** can write only one document at a time, so it writes the backup once the database took the change. A change that was refused is never backed up. The backup holds up nothing, and no message comes when only that fails.
- **When the page opens**, it makes the backups that are missing: of a change whose backup failed, of one that Claude wrote by hand, of one by an agent without the skill, of a list from before there were backups.
- **A damaged to-do is never backed up.** So the newest version is always one that was right.

## Considered options

- A hook: it runs only when Claude does something, its shell can't read claude.ai, and the files in a chat's workspace go away.
- The version from before each change: an agent that then ruins the to-do would take the last good change with it. The version from after it has that one too, and the one before is still there.
- One document for each version: somebody has to delete the old ones, and the database takes 25,000 documents.
- A backup in the to-do's own document: one write for both, but whatever replaces the document takes the backup with it.
- A file on the person's computer: claude.ai asks for each one.

## Consequences

- The version for the entry with the number n stands under the name n modulo 3, so the page finds the place for a new one without reading the old ones.
- A list takes about four times the room. The sample has 8 KB, and a database holds 100 MB.
- Deleting the page deletes its backups. Only an exported JSON file helps then (DEC-056).
- People who can change to-dos can write their backups too. `backups/list` takes the level of `meta`, so that the list's own backup can't be changed by them.
