---
id: DEC-065
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001#53
evidence: [RES-016]
decided: 2026-12-20 by Peter
---
# DEC-065: The Status view draws only the cards near the screen

A card in the Status view now has the parts of a list card (DEC-062), and those parts cost too much for every card of a long list (RES-016). The List view and the Histories already keep only what is near the screen in the page, with TanStack Virtual (DEC-026). Peter decided that the Status view does the same: each group's column draws only its cards near the screen, however many it has, and each of them is the whole card. The page no longer keeps a plain form of the cards far away.

Done therefore shows all of its cards in each lane, the last changed first, with no button for the rest. This replaces the part of DEC-042 that showed the ten that changed last and a button for the others.

The heading of a lane stays in sight too, as the names of the columns do. Under those names a bar shows the heading of the lane in sight, with its name, its count and the button that closes it. The next lane's heading pushes it out when it reaches the bar. The bar is apart from the board, because the board scrolls sideways in its own box and so can't hold anything in place while the page scrolls down. Closing a lane from the bar scrolls the page back to that lane's heading, so that a person keeps their place. The heading in the table stays, for a screen reader.
