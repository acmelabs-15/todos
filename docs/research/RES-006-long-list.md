---
id: RES-006
status: resolved
outcome: answered
kind: research
from: SPEC-001#04
date: 2026-12-18
---
# RES-006: How does a long list draw fastest?

## Question

A long list can have pages, or it can keep only the cards near the screen in the page. What does each cost, and what makes a card slow?

## Answer

Keeping only the near cards costs the same for 25 to-dos as for 1000, and less than a page of 25. What a card costs then decides how smoothly the list scrolls, and most of that was the design system's group around its two arrows.

## Findings

- Drawn whole, 25 to-dos take 1.4 seconds to paint, 50 take 4.7 and 100 take 16.7. Source: the list in headless Chrome on two shared processors, which is slower than a person's computer, checked 2026-12-18.
- With pages of 25, a list of 100 takes 1.8 seconds. Source: the same run, checked 2026-12-18.
- With TanStack Virtual and joined styles in place of the group, 25, 100 and 1000 to-dos take 0.2 seconds each. Source: the finished page in the same browser, checked 2026-12-18.
- Scrolling by one card took 0.75 seconds with the group and 0.17 without it. Source: the same browser with 300 to-dos, checked 2026-12-18.
- A group measures its buttons after each change below it, and each measure changes them again. Source: the group's controller in `@acmelabs/design-system-browser` 0.3.3, checked 2026-12-18.
- The page scrolls smoothly by a style of the design system, and then each correction of TanStack Virtual is an animation that the next one stops. Corrections have to ask for an instant jump. Source: the scroll position after each call, checked 2026-12-18.
- A first prototype seemed to take 0.05 seconds. That was wrong, because it counted the time before the cards were drawn. Source: the same measurement with the cards in it, checked 2026-12-18.

## Follow-ups

- The design system's group can measure once for a batch of changes. Then the arrows can use it again.

## Next action

None.
