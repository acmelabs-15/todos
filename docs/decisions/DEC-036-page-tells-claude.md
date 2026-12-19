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

The page keeps a note about what people did on it: the to-do that its viewer looks at, and every action by a person, newest first, with the old and the new values. When the page is open beside a chat, claude.ai hands that note to the chat with the person's next message. Nobody has to click or allow anything.

Peter wants Claude to know about his changes without being told. Nothing that claude.ai offers wakes a chat when a database changes, so Claude learns of them when the person speaks next.

The note is made from the History in the database, and not from what the open page remembers. So several changes between two messages are all in it, also those made before the page was loaded again or on another device. The room takes 4 KiB, which is about 20 to 30 actions. A long text is cut, and `older` counts the actions that did not fit. Claude then reads those in the History.

The page can't know when the person last wrote to Claude, so it doesn't pick what is new. Claude does, by the time of the newest action that it knows. The skill has a section on how to use the note, and on what can follow from each kind of change (DEC-055).

The note is a help and not a promise. Claude still reads the to-do before it changes it, and every History entry that is newer than its last read shows the same changes, also those made while no chat was open.

## Considered options

- A button that sends the changes to the chat: it starts Claude at once, but it is a click for each time, and only works beside an open chat.
- A comment to Claude on the page: it can wake a chat that watches the page, but the page needs a permission to write one, and the person wants none.
- Only what was changed since the page was opened: it is shorter, but a reload or a change on the phone would leave a hole that nobody sees.

## Consequences

- The page declares `room` beside its database. Where the room is missing, the page works the same without the note.
- Everybody who has a shared page open can see the note. They can read the same in the list.
