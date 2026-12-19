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

A long list can have pages, draw only the cards in sight with TanStack Virtual, or be one list that draws only the cards near the screen in full. Which one fits a list of to-dos best?

## Answer

One list, with every to-do in it. A card far from the screen holds only its title and its words as plain text, and gets its components when it comes near. It is the fastest of the three that were measured, also with 25 to-dos, and it keeps what the other two take away: one list to scroll, the browser's own search over all of it, and a screen reader that knows how many there are.

## Findings

- Drawn whole, 25 to-dos take 1.4 seconds to paint, 50 take 4.7 and 100 take 16.7. Source: the list in headless Chrome on two shared processors, which is slower than a person's computer, checked 2026-12-18.
- With pages of 25, a list of 100 takes 1.8 seconds. Source: the same run with the page as it is, checked 2026-12-18.
- With full cards only within 800 pixels of the screen, 25 to-dos take 0.05 seconds, 100 take 0.05 and 1000 take 0.12. Eight cards were whole at a time, and scrolling kept to 16 milliseconds a frame. Source: a prototype with one `IntersectionObserver`, in the same browser, checked 2026-12-18.
- TanStack Virtual was not measured. It would hold about as many whole cards at a time, so the same speed is likely. What differs is that the other to-dos are not in the page at all. Source: https://tanstack.com/table/latest/docs/framework/lit/guide/virtualization, checked 2026-12-18.
- The browser's own search found the 206th to-do in the prototype and scrolled to it, but the card grew as it was drawn and slid out below the screen. A finished version has to keep the title where it is. Source: `window.find` in the prototype, checked 2026-12-18.

## Follow-ups

- DEC-026 waits for Peter's choice.

## Next action

None.
