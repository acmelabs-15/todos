---
id: DEC-007
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-007: To-dos are cards, ordered by priority and what blocks them

The List view shows the cards in the order to do them, unless a person sorts them another way (DEC-020). Priority comes first, then the due date, and whatever blocks a to-do stands before it. A blocker is as urgent as the most urgent to-do that waits for it, so a P2 that holds up a P0 comes first. Its detail view lists the P0 under Blocks (DEC-011).

Peter asked for the order and the cards. He replaced the earlier layout, which had a group for what is ready and a group for what is held up. The order stays still while the person works, and is worked out again when they change a filter or open the page.
