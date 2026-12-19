---
id: IDEA-002
status: parked # define | specced | done | parked
result: # with status: done, the DEC-NNN or the commit SHA this idea produced
---
# IDEA-002: Claude responds by itself to what the person does on the page

## Intent
- Outcome: A conversation with Claude is open and in progress, with the page in its side panel. The person changes something on the page, and Claude brings it up in that same conversation.
- User: Peter, and everybody who uses the skill, in a text chat.
- Why now: After a to-do is opened again, Claude's suggestions wait until the person writes or speaks next (DEC-025), and Peter wants them at once.
- Success: Claude knows what the person did on the page when they next write, without being told.
- Constraint: Nothing to approve.
- Out of scope: A suggestion that only shows on the page, and a change made while no conversation is open. Peter wants an answer in the conversation that he is having. A live voice call that speaks up about his changes is out as well; see Out of scope below.

## Destination
A spec for the route that works, or a decision that waiting for the next message stays.

## Notes
- Skills: interview-me, ask-user-question, domain-modeling, context-engineering, source-driven-development for the tests.
- Peter named the trigger himself: a change of the page's database is enough, because each History entry says whether Claude or the person made it. His words on 2026-12-19: "if it wasn't Claude it was me".
- Peter made the situation precise on 2026-12-19: the page does not start Claude. The chat is already open and in progress, and he has opened the page in its side panel. So a route that opens a new chat is no answer, and one that lasts for a working session is worth more than one that lasts for days.
- He turned down the page asking Claude by itself with the answer on the page, on 2026-12-19: "I want it to be an active part of the conversation".
- Outcome of 2026-12-19: Peter is fine with what exists, where the update comes with his next message. DEC-036 had already decided that, so this idea adds no decision. No test was run, and nothing is built.
- If this comes up again: RES-010 has the routes. Peter wants the list to stay an artifact page that he can share, and no connector of his own. What was left for a chat is a small helper that watches the list (not tried), the page moving a reminder of the chat (not tried), and the page sending to the chat, which works with a dialog each time.

## Map
| # | Question | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Which routes are there from a change on the page, or in its database, to Claude in a conversation that is open? | research | resolved | — | RES-010 |
| 04 | Which route do we build, and what may it cost: an approval, or Claude usage? | interview | resolved | — | DEC-036 |

## Not yet specified
None.

## Out of scope
- Row 03, "Which of them does a voice call speak aloud?": Peter said on 2026-12-19 that a call reacting to his changes on the page isn't important. What he wants from a call is that its own changes show on the page at once, and that works. RES-010 keeps what was learned about calls.
- Row 02, "Which of them works in a text chat when it is tried, how fast, and how long does it last?": no route is built, so none has to be tried.
- Row 05, "Which changes does Claude respond to?": it goes with a route. The note has every change by a person (DEC-036).
