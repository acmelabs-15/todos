---
id: DEC-036
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-008]
decided: 2026-12-19 by Peter
---
# DEC-036: The page tells Claude what the person did

The page keeps a short note about its viewer: the to-do they look at and their last 15 changes. When the page is open beside a chat, claude.ai can hand that note to the chat with the person's next message. Nobody has to click or allow anything.

Peter wants Claude to know about his changes without being told. Nothing that claude.ai offers wakes a chat when a database changes, so Claude learns of them when the person speaks next.

The note is a help and not a promise. Claude still reads the to-do before it changes it, and every row of History that is newer than its last read shows the same changes, also those made while no chat was open.

## Considered options

- A button that sends the changes to the chat: it starts Claude at once, but it is a click for each time, and only works beside an open chat.
- A comment to Claude on the page: it can wake a chat that watches the page, but the page needs a permission to write one, and the person wants none.

## Consequences

- The page declares `room` beside its database. Where the room is missing, the page works the same without the note.
- Everybody who has a shared page open can see the note. It has IDs and the words of History, no titles.
