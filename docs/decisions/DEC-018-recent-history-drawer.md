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

The list's recent History opens as a drawer, on the side where the detail view opens, from an icon button in the app header after the one for the doc. The button stays there on a phone.

It used to stand under the last to-do. Peter found that the wrong place: it is about the list and not one more thing to do, and it was out of reach behind a long list. The history of one to-do stays in its detail view.

## Considered options

- A fifth view beside Order, Board, Map and Dates: those show the to-dos under the filters, and History follows neither.

## Consequences

- On a phone the header has no room for the word Synced beside the list's name. There the green dot says it, and the word is left to a screen reader. Every other state keeps its words or has a button.
