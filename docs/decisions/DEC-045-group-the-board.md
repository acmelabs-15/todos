---
id: DEC-045
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-045: The lanes of the Status view group by what a person chooses

A button beside Filters says what the lanes have in common: the category, the priority, the due date, or nothing, which is one lane without a name. The columns are always the statuses. It starts with the category, as DEC-012 has it. Peter asked for it.

- **A card that is dropped in another lane gets what that lane stands for**, its category or its priority. When the column is another one too, both are one action with one entry in the History and one Undo. The lanes of the due date take only their own cards, because "Later" is no date. So does the lane "No category".
- **The lanes of the priority hold each to-do under its own priority.** In the List view a blocker stands under the priority of what it holds up (DEC-020). Here a person gives a priority by dragging, so the card has to stand where they put it.
- **All four priorities have a lane, also an empty one**, because a card can go there. A category or a due date without a to-do has none.
- **The first lane of the due date says Before today**, and not Late, because it also has what was done in time.

## Considered options

- Group by tag: a to-do with two tags would stand there twice, and nobody could tell what a drag should do with the other tag.
- A lane for every category, also an empty one: a list can have many, and a search would leave mostly empty lanes.
