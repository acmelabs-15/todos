---
id: IDEA-003
status: parked # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-003: Sync a list with the tracker that it came from

## Intent
- Outcome: A list that was made from Jira, GitHub issues, a brain spec or a brain idea stays up to date with it, without an export and an import by hand.
- User: Peter, and everybody who uses the skill, also people with whom a list was shared.
- Why now: Not now. Peter set it aside on 2026-12-19, because all he wanted was an export (DEC-051).
- Success: open, rows 01 to 03.
- Constraint: A list that is connected to nothing asks for no permission, as today.
- Out of scope: A brain spec or idea that turns into GitHub issues.

## Destination
A spec for the sync that Peter confirmed, or a decision that the export is enough.

## Notes
- Skills: interview-me, ask-user-question, domain-modeling, source-driven-development.
- What Peter said he would want, on 2026-12-19. It is a start for the interview, and not decided:
  - A setting for each list, automatic or manual. Later that day he leaned to manual only.
  - A sync button in the header with an indicator, and a toggle tip with a button that starts the sync.
  - The page updates the tracker itself when it saves a change. For the rest the skill has a script that uses the access its user has: `git`, `gh`, or `acli` for Jira.
  - The note of the page (DEC-036) tells Claude that a change waits for its sync.
  - A sync that failed can be tried again in the toggle tip, and in a message that stays until the person closes it.
  - Each list syncs only with its own source. A brain spec or idea is changed in its Markdown files, on a branch with a pull request.
- RES-012 has what is known about the way there.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Can the page change an issue itself, what does the person approve, and what happens on a shared page? | research | in-progress | — | — |
| 02 | Does the sync also bring changes from the tracker into the list, and what happens when both sides changed the same fact? | interview | open | — | — |
| 03 | Is the sync automatic, manual, or a setting of the list? | interview | open | 01 | — |

## Not yet specified
How the first link between a list and its source is made, and what a change of the source's own form does.

## Out of scope
None yet.
