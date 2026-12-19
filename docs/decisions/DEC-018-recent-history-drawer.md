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
# DEC-018: History opens from the header

The History of the whole list opens as a drawer, on the side where the detail view opens, from an icon button in the app header. The button stays there on a phone. It stands before the appearance, which is a setting and comes last.

It holds every change, newest first, and so does the History of one to-do in its detail view. Both are drawn with TanStack Virtual, as the List view is (DEC-026), because a History only grows. It was called Recent history and showed 50 rows. Peter asked for the whole of it, and for this way to draw it.

It used to stand under the last to-do. Peter found that the wrong place: it is about the list and not one more thing to do, and it was out of reach behind a long list.

## Considered options

- A view of its own beside the others: those show to-dos, and History does not.
- The design system's Scroll Area around the rows: the drawer scrolls by itself, and in the detail view it would be a box that scrolls inside a panel that scrolls.
- The first 50 rows and a button for the rest: one more click, and then all of them are in the page at once.
