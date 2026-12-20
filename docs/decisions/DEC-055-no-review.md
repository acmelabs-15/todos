---
id: DEC-055
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-014]
decided: 2026-12-19 by Peter
---
# DEC-055: Claude works out what to check from the History

The person never has to check their own changes: that is for Claude. The page leaves nothing on a to-do for it, because the History already says what happened. Until now the page left a `review` there, with the IDs of what the to-do blocks, and the next agent had to read it, tell the person and take it away.

Claude does three things with what people did on the page:

1. **Find what is new.** The note from the page has the latest actions with their times (DEC-036). New is what came after the last one that Claude knows about.
2. **Work out what follows.** A to-do that is open again can have left work that no longer fits in the ones it blocks. A new due date can come before the one of a blocker. A finished to-do can free another one.
3. **Suggest.** Claude says what it would do about it, and changes nothing until the person says yes.

A new chat has no last action that it knows. It looks for to-dos that a person opened again after the last action on the ones they block. `status` lists those under `toCheck`, worked out from the History each time.

## Considered options

- Keep the `review`: it says nothing that the History doesn't, `status` left it out, and an agent that forgot to take it away left it there for good.
- Ask the person what changed: the History has to be enough.

## Consequences

- A to-do has no `review` any more, in the database, in the checks and on the page. One that an older page left there is not read.
- The same to-do can be named again in a new chat, until somebody works on what it blocks or finishes it again.
