---
id: DEC-043
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-043: A column of the Status view collapses, and no filter hides it

A button beside the name of a column collapses it to a narrow strip. The strip goes through all lanes. Its head has the count in the color of the status, and in each lane it says the name and how many to-dos of that lane are in it. A click anywhere on it opens the column again. A card can be dropped on it as on an open column, with the same marks when it can't stay there (DEC-042). The other columns take the room. All columns start open, and all lanes stay in sight.

Peter saw it in Jira and asked whether it is better than the Status filter that this view had for a few hours. It is: a hidden column is gone, and only a count on the Filters button says so. A collapsed one still shows its name and how much is in it, and still takes a card. Priority and tags stay in the Filters menu, because they choose to-dos. A collapsed column only changes how the board looks.

## Considered options

- Both the filter and the strip: a column could be missing for two reasons.
- The name of the column in the head of the strip: the head stays in sight in one line, and an upright name needs four.
- Remember what is collapsed for the next visit: the page also forgets the filters and the closed lanes, and starts the same for everybody.
