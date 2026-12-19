---
id: DEC-026
status: proposed
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-005]
decided: 2026-12-18 by Peter
---
# DEC-026: A long list has pages

The List view shows 25 cards at a time, with the design system's pagination under them when there are more. The address holds the page, such as `#page=2`, so that Back, a reload and a bookmark come back to it. A new search, filter or order starts at the first page. The address of an open detail view leads to the page that its to-do stands on.

Peter asked whether to have pages or to draw only the cards in sight, and has not chosen yet. Pages are built.

## Considered options

- Draw only the cards in sight, with TanStack Virtual: one long scroll feels lighter with hundreds of to-dos. But cards differ in height and grow when they open, the browser's own search finds only what is drawn, a screen reader loses count, and the page gets a library of its own to load. A to-do list seldom gets that long, and search, filters and sorting find things faster than scrolling.
