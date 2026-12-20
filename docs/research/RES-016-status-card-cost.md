---
id: RES-016
status: resolved
outcome: answered
kind: research
from: SPEC-001#53
date: 2026-12-20
---
# RES-016: What does a status card built like a list card cost?

## Question

A card in the Status view now has a data list, badges and the steps part of a list card (DEC-062, DEC-064). How much slower does that make the view with 300 to-dos, and what keeps it close to the card before?

## Answer

Every part of the design system costs about as much as a menu did in RES-005, so a card far from what is in sight must stay plain HTML. Only a card that comes near gets the real body, from a pool. With that, the view opens in 440 to 500 ms instead of 330 to 340, and a search that ends takes 90 to 300 ms instead of 70 to 190. What is left is the steps part of the about 60 cards near the screen, which the decision asks for. Neither making the stepper later nor a plain stack in place of `acme-v-stack` moved the numbers out of the noise, so both stayed as they were.

## Findings

- 277 of each part, added at once and drawn, take 43 ms as `span`, 300 as `acme-v-stack`, 204 as `acme-data-list`, 303 as `acme-text`, 194 as `acme-badge` and 321 as a badge with an icon. Source: each added alone to the page in headless Chrome through Playwright, checked 2026-12-20.
- With these parts on every card, the Status view with 300 to-dos opened in 1,188 ms instead of 329, and a search that ends took up to 1,208 ms instead of 175. Source: a list of 300 to-dos made from the sample, the card before (60ef2c4) and after on two ports, the same script in headless Chrome, checked 2026-12-20.
- With a plain far card and a pooled near body, it opens in 443 to 497 ms over four runs, against 329 and 341 before. A search that ends takes 86 to 297 ms against 70 to 187, and the page has 6,000 nodes instead of 3,860. Source: the same script, checked 2026-12-20.
- Making the stepper only when the steps first open gave 491 and 497 ms, so it was reverted. A plain stack in place of `acme-v-stack` gave 389 and 436 ms, within the same noise, and Peter kept the stack. Source: the same script, checked 2026-12-20.
- The design system's group measures its members after every change below it: a child added, an attribute written, a word changed, a resize, a font or a theme. It reads the computed style of itself and of each child and its own bounds, one frame later. It does this also when it is not attached, and then the result only says that each button stands alone. So "Prev" and "Next" stand in `acme-h-stack`, which has no such pass, with the outline style and size on each button. Source: `measure()` and `hostConnected()` in `dist/shared/group-layout.js` of `@acmelabs/design-system` 0.3.3, checked 2026-12-20.
- With each group's column virtual (task 54, DEC-065), the page holds 17 whole cards instead of 277, and 1,065 nodes instead of 3,782. The view opens in 302 and 304 ms against 323 and 349 for the card before task 53. A search that narrows takes 25 to 65 ms against 33 to 110, and one that ends 133 to 193 ms against 73 to 161. Two cards beyond the screen in each column, in place of one, gave 349 ms and 158 to 215 ms, so each column draws one. Source: the same script, the card before (60ef2c4) and after on two ports, checked 2026-12-20.
- After the review of task 54 the view opens in 245 ms in two runs, a search that narrows takes 19 to 54 ms and one that ends 77 to 158 ms, all inside the range of the card before task 53. The page holds 9 cards and 832 nodes. Three changes did it: `keyed` takes out what goes before it places what stays, so a kept card is never put in again; a group's column far from the screen draws no card; and while a person scrolls, only new cards are filled in. Source: the same script, checked 2026-12-20.
- With a virtualizer for each group's column, each one moved the window when a card above the screen got its height. Those moves add up across the columns of a lane, so the board's virtualizers keep no place, and the browser's scroll anchoring does it. Scrolling up by 300 px moves a card on the screen by 301 to 302 px. Source: `shouldAdjustScrollPositionOnItemSizeChange` in `@tanstack/virtual-core` 3.22.2, and the page in headless Chrome, checked 2026-12-20.
- The buttons after the steps are made only when the steps first open, because they are hidden while the steps are closed. Source: `plugin/skills/todos/assets/page/steps.ts`, checked 2026-12-20.

## Follow-ups

- The design system could connect its parts more cheaply, as RES-005 and RES-006 ask too. Then a far card could use the real parts again.
- The group's pass is reported as https://github.com/acmelabs-15/design-system/issues/29. Once it is gone, "Prev" and "Next" can stand in `acme-group` again.

## Next action

None.
