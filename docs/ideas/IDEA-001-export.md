---
id: IDEA-001
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-001: Take the to-do list out of the page

## Intent
- Outcome: A person can take their list out of the page. What it comes out as is open, row 01.
- User: Peter, and everybody who uses the skill.
- Why now: Version 0.2.0 is out, and Peter asked to design export next.
- Success: open, rows 01 to 04.
- Constraint: The person gives no permission that Claude or the page keeps. Samples hold invented to-dos only.
- Out of scope: open, row 01.

## Destination
A spec for export that Peter confirmed, or a decision that what exists is enough.

## Notes
- Skills: ask-user-question, domain-modeling, context-engineering.
- What exists, checked 2026-12-19: Claude gives a copy as a list file, and the skill can make a page from it again. The menu of claude.ai exports any page as Markdown, and ours hands it a table with every to-do, also the hidden ones, with ten columns. The table has no History and no dates of when something was done.
- What a page can do, from the types of the `downloads` capability, runtime contract 0.2.111: offer a file it made, among them `json`, `md`, `csv`, `xlsx`, `pdf`, `html` and `ics`. claude.ai usually shows a confirmation with the name and the size of the file. A small file of a common type may skip it. It is not a permission that stays. Somebody who has only the public link can't save one.
- Pending question: row 01.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | What does Peter want to do with an exported list? | interview | open | — | — |
| 02 | Which formats does that need, and can one of them serve more than one use? | interview | open | 01 | — |
| 03 | What goes into it: the to-dos that the filters show or all of them, the done ones, the History? | interview | open | 01 | — |
| 04 | Where does a person start it: in the page, through Claude, or both? | interview | open | 01 | — |
| 05 | Does a file from a published page arrive on a computer and on a phone, and what does claude.ai show before it? | research | open | 02, 04 | — |

## Not yet specified
Whether a file that was exported can come back into a list that exists, and what wins then.

## Out of scope
None yet.
