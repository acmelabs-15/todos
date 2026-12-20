---
id: DEC-062
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: [RES-005, RES-016]
decided: 2026-12-19 by Peter
---
# DEC-062: A card in the Status view has the facts and the steps of a list card

A card in the Status view put its due date on one line, and "1 of 3 steps" and the priority on the next. Without steps the priority stood beside the due date, which looked wrong to Peter. Now the card is built like a card in the List view: the title, then the due date and the priority as a data list, then the steps. The steps are the same part as on a list card and in the detail view, with the active step and the two arrows in their heading. A to-do without steps shows no steps. DEC-064 later moved the buttons of this card under its steps, so that its heading has room for the step's words.

The card is narrower than a list card, so its due date leaves out the date that a list card adds in brackets: "2 days late" and not "2 days late (Thu, Dec 17)". The name Due beside it says the rest. The priority is still a menu, and a card far from what is in sight still waits with the menu and the steps until it comes near (RES-005).

This replaces the part of DEC-011 that gave a card in the Status view "1 of 3 steps" and put the buttons under the steps. The rest of DEC-011 stands.

## Considered options

- The full due date of a list card: it is wider than the card in four columns beside the sidebar.
- The category in the data list too: the lanes often group by category already, and Peter asked for the due date and the priority.
