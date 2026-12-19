---
id: RES-004
status: resolved
outcome: answered
kind: research
from: SPEC-001#04
date: 2026-12-18
---
# RES-004: Why do badges have the wrong color on the page?

## Question

With status as a badge, "In progress" had a pink background in light mode, and every badge lost its background in dark mode. Is that the page or the design system?

## Answer

One of each. The pink is a fault of the design system, and the page corrects it. In dark mode the page was missing something: a component asks the theme scope around it whether it is dark, and the page had none. The whole page now stands in an `acme-theme` element.

## Findings

- The low-contrast blue badge takes its background from `oklch(from var(--ds-blue-200) .94 calc(c * 1.3) h)`. That blue is so pale that the browser gives it no hue, and no hue counts as 0, which is pink: rgb(249, 229, 234). Gray, amber, red and green come out right. Source: `dist/chunks/all-afqhmva1.js` in `@acmelabs/design-system-browser` 0.3.3, and the color that Chrome computed, checked 2026-12-18.
- A component sets `data-dark` on itself from the theme scope, not from `data-acme-appearance` on the root. Colors that are tokens followed the root, so only styles for `data-dark`, such as a badge's background, were wrong. Source: `dist/chunks` of the same package, checked 2026-12-18.
- Inside `acme-theme`, with its `appearance` set, the badges are right in dark mode. Source: screenshots of `bun run preview` and the sample page in Chrome, checked 2026-12-18.
- The palette's blues have other values on a screen that shows more colors: `--ds-blue-800` is rgb(0, 98, 209) on an ordinary one and about rgb(0, 90, 232) on Peter's. The solid button uses `--accent`, which is #0062d1 on both. Source: a screenshot from Peter's screen and the `color-gamut: p3` rules in `styles/tokens.css` of design system 0.3.3, checked 2026-12-18.

## Follow-ups

- The design system can mend the blue badge by taking the hue from a stronger blue. Then the correction in `plugin/skills/todos/assets/page/page.css` can go.

## Next action

None.
