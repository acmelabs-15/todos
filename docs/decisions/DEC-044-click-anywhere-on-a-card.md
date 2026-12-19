---
id: DEC-044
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
# DEC-044: A click anywhere on a to-do opens it

In the List, the Status and the Deps view, a click anywhere on a to-do opens its detail view. What has a use of its own there keeps it: the menus, and the steps with their buttons. Over the card the pointer is a hand, also where the card can be dragged, and the card gets a little darker. The title has no underline, because all of the card is the link. Peter asked for it. He likes how Jira does it.

The link of the title lies over the whole card, and the controls lie over the link. So it stays a real link: it has an address, opens in a new tab with the usual keys, and is one stop for the keyboard and a screen reader. In Deps the design system's diagram has a button in its place, so a to-do there has no address to open in a new tab. The design system's guide for cards asks for that.

## Considered options

- A listener for clicks on the card: it has to know every control on it, and a new tab or a middle click does nothing.
- The hand that grabs, for a card that can be dragged: it hides that a click opens the card, which people do far more often.
