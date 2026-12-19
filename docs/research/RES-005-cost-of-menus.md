---
id: RES-005
status: resolved
outcome: answered
kind: research
from: SPEC-001#04
date: 2026-12-18
---
# RES-005: What do the menus cost in a long list?

## Question

With a status menu and a priority menu on every card, the page hung on a list of 100 to-dos. What takes the time, and what does the page do about it?

## Answer

Every menu of the design system watches everything around it, and reads the whole theme again when something there changes. Each card that joins the list is such a change, so 32 cards set off each other's menus again and again. The page now makes the choices of a menu when a person first needs them. In Status and in Deps it makes the menus only for a to-do that is near what is in sight, and a card in Status gives them back when it leaves. The design system's group around the two arrows cost about as much as the rest of a card, so styles join them now (RES-006).

## Findings

- 32 cards took 0.9 seconds to paint before the menus and 14.7 seconds with them. With menus made on demand it is 2.5 seconds, and without the joined arrows it would be 0.5. Source: the list drawn in headless Chrome on two shared processors, which is slower than a person's computer, checked 2026-12-18.
- The time goes into `refresh` of the overlay theme, which copies each theme value by itself whenever an ancestor's children or attributes change. Source: a profile of the same run, and `dist/chunks/all-nhjy3qx3.js` in `@acmelabs/design-system-browser` 0.3.3, checked 2026-12-18.
- A group measures its buttons again after any attribute below it is written, also with the same value. The page now writes an attribute only when it is new. Source: the group's `MutationObserver` in the same package, checked 2026-12-18.
- In the Status view with 300 to-dos, a priority menu and a button for the steps on every card took the view from 226 to 1,674 ms, and a search that ends from 148 to 719. In Deps, two menus in each node took it from 328 to 1,091 ms. With both made only when a card comes near what is in sight, it is 189, 179 and 315 ms. Source: the same list before and after in headless Chrome, checked 2026-12-19.
- 235 menus take 489 ms to make, 235 buttons that show more 464, and 235 badges 74. Source: each drawn alone in the same page, checked 2026-12-19.
- Cards of the Status view are used again for other to-dos, and at first each kept the menus it once got. After 45 searches all 300 cards had them: a search that ends took 705 to 1,084 ms instead of 344, and the page had 44,399 nodes instead of 22,389. Now a card gives its menus back when it leaves, and about 40 sets serve the whole view. The same search takes 90 to 250 ms, with 17,252 nodes before and after. Source: 24 searches in headless Chrome, checked 2026-12-19.

## Follow-ups

- The design system can wait with reading the theme until a menu opens, and can gather a group's measuring into one pass. Then the menus can be made with their cards again.

## Next action

None.
