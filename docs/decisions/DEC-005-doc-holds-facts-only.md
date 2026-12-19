---
id: DEC-005
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-005: A to-do holds facts only

Status, next step and "blocked" are never written down, because the steps and the blockers decide them. A finished blocker stays in place.

Peter's to-do doc at that time wrote those down, in a table of 12 columns and a separate Details section. A check of it found next steps that no longer matched their steps. With facts only, completing a step changes one value and adds one History row, so there is nothing to forget, and an undo needs no repair.

## Considered options

- Write them down too, so that an agent can read them: they have to be kept right with every step and blocker, also the ones of other to-dos.

## Consequences

- An agent that reads the list works out the status itself. The skill says how, and its script does it for a long list (DEC-029).
- The page carries the same rules as the script.
