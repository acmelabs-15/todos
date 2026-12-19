---
id: IDEA-002
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-002: Claude responds by itself to what the person does on the page

## Intent
- Outcome: A conversation with Claude is open and in progress, with the page in its side panel. The person changes something on the page, and Claude brings it up in that same conversation.
- User: Peter, and everybody who uses the skill, in a text chat and in a live voice call.
- Why now: After a to-do is opened again, Claude's suggestions wait until the person writes or speaks next (DEC-025), and Peter wants them at once.
- Success: open, rows 02 to 05.
- Constraint: Nothing to approve each time. One approval that is remembered is open, row 04.
- Out of scope: A suggestion that only shows on the page, and a change made while no conversation is open. Peter wants an answer in the conversation that he is having.

## Destination
A spec for the route that works, or a decision that waiting for the next message stays.

## Notes
- Skills: interview-me, ask-user-question, domain-modeling, context-engineering, source-driven-development for the tests.
- Peter named the trigger himself: a change of the page's database is enough, because each History entry says whether Claude or the person made it. His words on 2026-12-19: "if it wasn't Claude it was me".
- Peter made the situation precise on 2026-12-19: the page does not start Claude. The chat is already open and in progress, and he has opened the page in its side panel. So a route that opens a new chat is no answer, and one that lasts for a working session is worth more than one that lasts for days.
- He turned down the page asking Claude by itself with the answer on the page, on 2026-12-19: "I want it to be an active part of the conversation".
- Tests for rows 02 and 03, in this order. Each starts only after Peter's yes:
  1. A reminder of the chat in a call in which nobody talks.
  2. A small helper that watches the sample list and ends at Peter's first change, for 2, 10 and 30 minutes, in a chat and in a call.
  3. A throwaway page that moves the time of a reminder of the chat.
  4. A tiny connector with a task that ends by itself, on the web, the desktop and the phone, and with a call.
  5. On the Mac, whether the artifact database can be reached from Claude Code, and then a small mod.
- Two changes help every route: the time and the author of the last change as two plain facts on each to-do, and no signal for Claude's own changes.

### Row 05 — partial
- Settled: Claude responds to changes that Peter makes, and not to its own.
- Source: Peter's message on 2026-12-19, "the agent automatically responding to my changes made from the interactive artifact".
- Conditions: none stated.
- Open: whether every change counts, or only some, such as opening a to-do again or finishing one that others wait for.
- Next: ask that once a route works.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Which routes are there from a change on the page, or in its database, to Claude in a conversation that is open? | research | resolved | — | RES-010 |
| 02 | Which of them works in a text chat when it is tried, how fast, and how long does it last? | task | open | 01 | — |
| 03 | Which of them does a voice call speak aloud? | task | open | 01 | — |
| 04 | Which route do we build, and what may it cost: one approval, Claude usage, a server of Peter's own? | interview | open | 02, 03 | — |
| 05 | Which changes does Claude respond to? | interview | open | — | — |

## Not yet specified
How a person turns it on and off, and what Claude does with many changes in a row.

## Out of scope
None yet.
