---
id: DEC-026
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-005, RES-006]
decided: 2026-12-18 by Peter
---
# DEC-026: A long list is drawn with TanStack Virtual

The List view is one list, however long it is. TanStack Virtual works out which cards are near the screen and where they stand, and only those are in the page. There are no pages.

The page uses `@tanstack/virtual-core`. The package for Lit wraps the same code for elements that are built with Lit, and this page only uses such elements. An installed skill has no packages, so the skill holds the parts it uses as one file with its license, which `bun run vendor` makes from the installed version. A test compares the two.

Peter chose this. He would rather use a package than code of our own that does the same.

## Considered options

- Pages: they cut one list into parts that mean nothing to a person.
- Code of our own that keeps the far cards as plain text: the browser's own search would find all of them. But it has to do the hard part itself, which is to keep the place while heights change, and that is what the package is for.
- Load it from the CDN, as the design system is: the list had to wait for it on a slow line, and the CDN makes that file itself, so nothing says that it stays the same.

## Consequences

- The two Histories are drawn the same way, inside their drawers (DEC-018). Their rows stay where they are in the page and take new words while a person scrolls. A row that Claude adds at the top doesn't move the one that a person reads.
- The browser's own search finds only the cards near the screen. The search field of the page finds every to-do.
- A card that scrolls away is taken out, and the next to-do that comes near gets it. The design system keeps parts of every card in memory, so new ones would add up (RES-006). The page remembers which steps were open, and a card with the focus stays.
- A screen reader hears the place of a card in its group and how many the group has, such as 3 of 12.
- The two arrows of a card are joined by the page's styles and not by the design system's group, which is too slow for a list (RES-006).
