---
id: DEC-012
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
# DEC-012: A board shows status in columns and categories in lanes

Peter asked for a view with swimlanes, close to Jira's. The Board view, which DEC-020 calls Status, has a column for each status and a lane for each category. Since DEC-045 the lanes can also be something else. DEC-008 had turned a board down, because nobody could move a card on it. The board earns its place by showing at once where everything stands. Since DEC-042 a card can be dragged too. A click on a category's name closes its lane. All views have the same width, so that nothing moves when a person goes from one to another.

This replaces the part of DEC-008 that turned a board down.

## Considered options

- Lanes by priority: the order of the cards in a cell already shows it, and the priority badge says it. Since DEC-045 a person can choose them.
- Dragging a card to another column: it would have to tick steps or undo them, and nobody could tell which. The dialogs that came later ask for that (DEC-042).
