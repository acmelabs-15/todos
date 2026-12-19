---
id: IDEA-002
status: define # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-002: Claude responds by itself to what the person does on the page

## Intent
- Outcome: A conversation with Claude is open and in progress, with the page in its side panel. The person changes something on the page, and Claude brings it up in that same conversation.
- User: Peter, and everybody who uses the skill, in a text chat.
- Why now: After a to-do is opened again, Claude's suggestions wait until the person writes or speaks next (DEC-025), and Peter wants them at once.
- Success: open, rows 02, 04 and 05.
- Constraint: Nothing to approve each time. One approval that is remembered is open, row 04.
- Out of scope: A suggestion that only shows on the page, and a change made while no conversation is open. Peter wants an answer in the conversation that he is having. A live voice call that speaks up about his changes is out as well; see Out of scope below.

## Destination
A spec for the route that works, or a decision that waiting for the next message stays.

## Notes
- Skills: interview-me, ask-user-question, domain-modeling, context-engineering, source-driven-development for the tests.
- Peter named the trigger himself: a change of the page's database is enough, because each History entry says whether Claude or the person made it. His words on 2026-12-19: "if it wasn't Claude it was me".
- Peter made the situation precise on 2026-12-19: the page does not start Claude. The chat is already open and in progress, and he has opened the page in its side panel. So a route that opens a new chat is no answer, and one that lasts for a working session is worth more than one that lasts for days.
- He turned down the page asking Claude by itself with the answer on the page, on 2026-12-19: "I want it to be an active part of the conversation".
- Tests for row 02, in this order. Each starts only after Peter's yes:
  1. A small helper that watches the sample list and ends at Peter's first change, for 2, 10 and 30 minutes.
  2. A throwaway page that moves the time of a reminder of the chat.
- Two changes help every route: the time and the author of the last change as two plain facts on each to-do, and no signal for Claude's own changes.

### Row 04 — partial
- Settled: the list stays an artifact page, because Peter can share it with other people and it doesn't need a project around it. So the page doesn't become an app of a connector.
- Source: Peter's message on 2026-12-19: "what's nice about having a page artifact is I can share it with other people".
- Leaning: no connector of his own ("I'm not wild about the connector"). The page sending to the chat "doesn't sound too bad". It works today, from a click, with claude.ai's dialog each time (RES-010), and for each person it goes to their own chat.
- Open: whether a dialog each time is acceptable, if the helper of row 02 doesn't last.
- Next: run the first test of row 02, then ask.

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
| 04 | Which route do we build, and what may it cost: an approval, or Claude usage? | interview | open | 02 | — |
| 05 | Which changes does Claude respond to? | interview | open | — | — |

## Not yet specified
How a person turns it on and off, and what Claude does with many changes in a row.

## Out of scope
- Row 03, "Which of them does a voice call speak aloud?": Peter said on 2026-12-19 that a call reacting to his changes on the page isn't important. What he wants from a call is that its own changes show on the page at once, and that works. RES-010 keeps what was learned about calls.
