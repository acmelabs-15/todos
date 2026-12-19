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

Every menu of the design system watches everything around it, and reads the whole theme again when something there changes. Each card that joins the list is such a change, so 32 cards set off each other's menus again and again. The page now makes a card's menus when a person first needs them. The joined arrows cost about as much as the rest of a card, and stay.

## Findings

- 32 cards took 0.9 seconds to paint before the menus and 14.7 seconds with them. With menus made on demand it is 2.5 seconds, and without the joined arrows it would be 0.5. Source: the list drawn in headless Chrome on two shared processors, which is slower than a person's computer, checked 2026-12-18.
- The time goes into `refresh` of the overlay theme, which copies each theme value by itself whenever an ancestor's children or attributes change. Source: a profile of the same run, and `dist/chunks/all-nhjy3qx3.js` in `@acmelabs/design-system-browser` 0.3.3, checked 2026-12-18.
- A group measures its buttons again after any attribute below it is written, also with the same value. The page now writes an attribute only when it is new. Source: the group's `MutationObserver` in the same package, checked 2026-12-18.

## Follow-ups

- The design system can wait with reading the theme until a menu opens, and can gather a group's measuring into one pass. Then the menus can be made with their cards again.

## Next action

None.
