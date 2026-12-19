---
id: DEC-017
status: superseded by DEC-039
kind: decision
adr-test:
  hard-to-reverse: true
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-017: What holds a to-do up from outside is a blocker too

A to-do can wait for something outside its list, such as an order or a reply. That was a fact of its own, Waiting on, with a status of its own. Peter could not tell it from what blocks a to-do, and asked to make it one kind of blocker. It is now an external blocker: a name, with a link when there is a page for it.

In the database each one has a name and an address, which is blank when there is no page for it. On the page it stands in Blocked by with the other blockers, with a badge that says External. A click opens its link in a new window, where another to-do would open its detail view. The status Waiting is gone: such a to-do is Blocked.

Every link that leads out of the list has the same icon and opens in a new window: an external blocker with an address, an entry of Links, and a web link in the details. A link to another to-do never has it.

## Considered options

- Keep the status Waiting for it: it says that the next move is somebody else's, but it brings back two words for one thing. The badge says it instead.
- Turn its steps off, as another to-do that blocks it would: the page cannot know when the order arrives. A person knows, and often a step is what they do when it does.

## Consequences

- Somebody has to take an external blocker away, because nothing else tells that it is settled. The person does it on the page with the same button as for another blocker, and Claude does it when asked. Until then the to-do stays Blocked, unless all its steps are done.
