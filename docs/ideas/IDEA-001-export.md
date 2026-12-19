---
id: IDEA-001
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-001: Make a list from another tracker, and export one as a CSV file

## Intent
- Outcome: A person asks Claude for a to-do list made from Jira, GitHub issues, a brain spec, a brain idea, or something like them. They export a list as a CSV file that Jira can take (DEC-051).
- User: Peter, and everybody who uses the skill.
- Why now: Version 0.2.0 is out, and Peter asked to design export next.
- Success: open, rows 03 to 06.
- Constraint: The person gives no permission that the page keeps. Samples hold invented to-dos only.
- Out of scope: A sync with a tracker (IDEA-003), a document to print, and a backup button on the page.

## Destination
A spec for the import and the export that Peter confirmed.

## Notes
- Skills: ask-user-question, domain-modeling, context-engineering.
- What exists, checked 2026-12-19: Claude gives a copy as a list file, and the skill can make a page from it again. The menu of claude.ai exports any page as Markdown, and ours hands it a table with every to-do, also the hidden ones, with ten columns. The table has no History and no dates of when something was done.
- What a page can do, from the types of the `downloads` capability, runtime contract 0.2.111: offer a file it made, among them `json`, `md`, `csv`, `xlsx`, `pdf`, `html` and `ics`. claude.ai usually shows a confirmation with the name and the size of the file. A small file of a common type may skip it. It is not a permission that stays. Somebody who has only the public link can't save one.
- Row 04, partial: a person starts the export by hand. Open: on the page, through Claude, or both.
- Pending question: row 04.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | What does Peter want to do with an exported list? | interview | resolved | — | DEC-051 |
| 02 | Which formats does that need, and can one of them serve more than one use? | interview | resolved | 01 | DEC-051 |
| 03 | What goes into the file: only open to-dos or the done ones too, and are steps rows of their own? | interview | open | 06 | — |
| 04 | Where does a person start the export: on the page, through Claude, or both? | interview | open | 01 | — |
| 05 | Does a file from a published page arrive on a computer and on a phone, and what does claude.ai show before it? | research | open | 04 | — |
| 06 | How does each fact of the four sources become a fact of a to-do, and which columns does the CSV file need for Jira? | research | in-progress | 01 | — |

## Not yet specified
None.

## Out of scope
- Rows 07 to 10, about a sync with the tracker: they are an idea of their own now, IDEA-003.
