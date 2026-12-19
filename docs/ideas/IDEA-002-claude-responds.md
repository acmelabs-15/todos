---
id: IDEA-002
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-002: Claude responds by itself to what the person does on the page

## Intent
- Outcome: The person changes something on the page, and Claude brings it up in the conversation they are having.
- User: Peter, and everybody who uses the skill, in a text chat and in a live voice call.
- Why now: After a to-do is opened again, Claude's suggestions wait until the person writes or speaks next (DEC-025), and Peter wants them at once.
- Success: open, rows 02 to 05.
- Constraint: Nothing to approve each time. One approval that is remembered is open, row 04.
- Out of scope: A suggestion that only shows on the page. Peter wants it in the conversation.

## Destination
A spec for the route that works, or a decision that waiting for the next message stays.

## Notes
- Skills: interview-me, ask-user-question, domain-modeling, context-engineering, source-driven-development for the tests.
- Peter named the trigger himself: a change of the page's database is enough, because each History entry says whether Claude or the person made it. His words on 2026-12-19: "if it wasn't Claude it was me".
- He turned down the page asking Claude by itself with the answer on the page, on 2026-12-19: "I want it to be an active part of the conversation".
- The notes of the seven researchers stand outside the repository until RES-010 holds what matters of them.

### Row 05 — partial
- Settled: Claude responds to changes that Peter makes, and not to its own.
- Source: Peter's message on 2026-12-19, "the agent automatically responding to my changes made from the interactive artifact".
- Conditions: none stated.
- Open: whether every change counts, or only some, such as opening a to-do again or finishing one that others wait for.
- Next: ask that once a route works.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Which routes are there from a change on the page, or in its database, to Claude in a conversation that is open? | research | in-progress | — | — |
| 02 | Which of them works in a text chat when it is tried, how fast, and how long does it last? | task | open | 01 | — |
| 03 | Which of them does a voice call speak aloud? | task | open | 01 | — |
| 04 | Which route do we build, and what may it cost: one approval, Claude usage, a server of Peter's own? | interview | open | 02, 03 | — |
| 05 | Which changes does Claude respond to? | interview | open | — | — |

## Not yet specified
How a person turns it on and off, and what Claude does with many changes in a row.

## Out of scope
None yet.
