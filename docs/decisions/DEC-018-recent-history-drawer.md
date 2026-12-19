---
id: DEC-018
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-018: Recent history opens from the header

The list's recent History opens as a drawer, on the side where the detail view opens, from an icon button in the app header. The button stays there on a phone. It stands after the sync state and before the doc: both of the first two are about what changed, the doc leads off the page, and the appearance is a setting and comes last. The sync state is first because its words change, and only there can it grow without moving the others.

It used to stand under the last to-do. Peter found that the wrong place: it is about the list and not one more thing to do, and it was out of reach behind a long list. The history of one to-do stays in its detail view.

## Considered options

- A view of its own beside the others: those show to-dos, and History does not.
