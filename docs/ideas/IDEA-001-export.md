---
id: IDEA-001
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-001: Make a list from another tracker, and put a list into one

## Intent
- Outcome: A person asks Claude for a to-do list made from a Jira sprint, board or backlog, from GitHub issues, from a brain spec or from a brain idea. They can also ask Claude to put a list into one of those (DEC-048). The two stay in sync, automatically or with a button (DEC-049).
- User: Peter, and everybody who uses the skill.
- Why now: Version 0.2.0 is out, and Peter asked to design export next.
- Success: open, rows 03, 04, 06, 08 and 09.
- Constraint: A list that is connected to nothing asks for no permission, as today. A connected one asks once for the connector. Samples hold invented to-dos only.
- Out of scope: A spreadsheet, a document to print, and a backup button on the page.

## Destination
A spec for both directions that Peter confirmed.

## Notes
- Skills: ask-user-question, domain-modeling, context-engineering.
- What exists, checked 2026-12-19: Claude gives a copy as a list file, and the skill can make a page from it again. The menu of claude.ai exports any page as Markdown, and ours hands it a table with every to-do, also the hidden ones, with ten columns. The table has no History and no dates of when something was done.
- What a page can do, from the types of the `downloads` capability, runtime contract 0.2.111: offer a file it made, among them `json`, `md`, `csv`, `xlsx`, `pdf`, `html` and `ics`. claude.ai usually shows a confirmation with the name and the size of the file. A small file of a common type may skip it. It is not a permission that stays. Somebody who has only the public link can't save one.
- Row 09, assumed: the sync goes both ways. Claude recommended it twice, and Peter has not objected or answered yet. Open: which side wins when both changed the same fact.
- Pending question: row 09.
- Row 04, partial: the sync button is on the page (DEC-049). Making a list from a tracker, and putting one into a tracker the first time, goes through Claude. Open: whether the page starts either of them too.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | What does Peter want to do with an exported list? | interview | resolved | — | DEC-048 |
| 02 | Which formats does that need, and can one of them serve more than one use? | interview | superseded by 06 | 01 | — |
| 03 | What goes along: only open to-dos or the done ones too, and the History? | interview | open | 06 | — |
| 04 | Where does a person start it: through Claude only, or on the page too? | interview | open | 06 | — |
| 06 | Which facts of a to-do have a match in Jira, GitHub issues, a brain spec and a brain idea, both ways, and what gets lost? | research | in-progress | 01 | — |
| 07 | Is it one copy, or can Claude bring both sides up to date again later? | interview | resolved | 01 | DEC-049 |
| 08 | Can the page change an issue itself, what does the person approve, and what happens on a shared page? | research | in-progress | 07 | — |
| 09 | Does the sync also bring changes from the tracker into the list, and which side wins when both changed? | interview | open | 07 | — |
| 10 | A brain spec and a brain idea are files in a repository, which the page can't reach on a computer. How do they sync? | interview | resolved | 01 | DEC-050 |

## Not yet specified
Whether a file that was exported can come back into a list that exists, and what wins then.

## Out of scope
- Row 05, "Does a file from a published page arrive on a computer and on a phone, and what does claude.ai show before it?": the list goes into the tracker itself and not into a file.
