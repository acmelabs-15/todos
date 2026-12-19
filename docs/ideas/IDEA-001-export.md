---
id: IDEA-001
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-001: Make a list from another tracker, and export one as a CSV or a JSON file

## Intent
- Outcome: A person asks Claude for a to-do list made from Jira, GitHub issues, a brain spec, a brain idea, or something like them. They export a list as a CSV file that Jira can take, or as a JSON file (DEC-051).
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
- Row 04, partial. What Peter said on 2026-12-19:
  - A sync button in the header opens a dialog. It has a select for the method: the export, and Jira and GitHub as options that can't be picked yet.
  - The to-dos are a nested list with checkboxes, under their categories, and all of them are picked at first.
  - The footer has Cancel, and a button that says Export or Sync, after the method.
  - That button closes the dialog. The button in the header shows a spinner until it is finished.
  - Then a message says that it worked or failed. The person closes it. After a failure it has a button to try again.
- Row 03, partial. Peter wants a to-do to be a task and a step a sub-task, the list itself to be their parent, and what blocks what as Jira's own links. He pointed out that Jira has a history too.
  - Claude recommends: the list is an epic, with the link of the page in its description. Our IDs stay, and the file has a number made from each, such as 4000 for T-004 and 4002 for T-004.2, because Jira gives each issue a new key anyway (RES-011). The history stays out: Jira's own XML export leaves it out too, and the link in the epic leads to the page that has it.
- When a to-do is left out that blocks one which goes along, the file can't hold that blocker. The dialog says so.
- Peter said on 2026-12-19 that the epic has the name of the list, as the header of the page shows it, and that there are two formats, CSV and JSON.
- The JSON file, as Claude recommends it: the epic with its tasks in it, each with its sub-tasks, and all that the list has, also the History. It is for other tools, because the CSV file is there for Jira.
- The ID of the epic is the ID of the artifact, as Peter proposed on 2026-12-19. In the CSV file the rows are connected by numbers, and the ID of the artifact stands in the column with our own IDs. Open: whether the page can read the ID of its artifact.
- Pending question: Peter's yes to this intent, and to building it.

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
