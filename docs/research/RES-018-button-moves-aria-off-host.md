---
id: RES-018
status: resolved
outcome: answered
kind: task
from: SPEC-001#55
date: 2026-12-20
---
# RES-018: The button moves its ARIA attributes off its own element

## Question

The arrow of a lane's button in the Status view does not turn while the lane is closed. `page.css` turns it with `.lane-toggle[aria-expanded="false"]`. Why does that selector match nothing?

## Answer

An `acme-button` takes `role` and eight `aria-*` attributes off its own element as soon as it is in the page. It writes them on the native button inside its shadow root. Its own `getAttribute` and `hasAttribute` still give the value, so a script reads `"false"`. But a selector in the page's styles finds no attribute on the element.

So the page's styles can't select a design-system button by one of these nine attributes. The lane's button now carries `data-closed`, as a column's heading carries `data-collapsed`. The style turns the arrow from that.

## Findings

- The nine names are `role`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-autocomplete` and `aria-activedescendant`. Source: `node_modules/@acmelabs/design-system/dist/shared/semantic-element.js:3`, version 0.3.3, checked 2026-12-20.
- When one of them is written on an element in the page, the element keeps the value and removes the attribute with `Element.prototype.removeAttribute.call(this.host, name)`. Source: the same file, `:108` and `:158`, checked 2026-12-20.
- The element's `getAttribute` and `hasAttribute` give the kept value for those names. So a script and a test can't see that the attribute is gone. Source: the same file, `:276` to `:282`, checked 2026-12-20.
- The contract of `acme-button` lists these methods as inherited from `AcmeSemanticElement`. It says nothing about the attribute leaving the element. Source: `get_component` for `acme-button` in the design system's MCP, version 0.3.3, checked 2026-12-20.
- In the preview, a lane's button has no `aria-expanded` on its element: `Element.prototype.getAttribute` gives `null`. The native button inside has `"false"` once the lane is closed. Source: the preview of the sample list in headless Chrome, checked 2026-12-20.
- With `data-closed`, the arrow's computed transform is `matrix(0, -1, 1, 0, 0, 0)`, a turn of -90 degrees. This is so in the table's heading and in the lane bar. Source: the same preview, checked 2026-12-20.
- With reduced motion, the transition is `0s` and the arrow still turns. Source: the same preview, checked 2026-12-20.
- happy-dom loads no design system in the tests, so the attribute stays on the element. A test of `aria-expanded` passes on the broken page, so the tests check `data-closed`. Source: `plugin/skills/todos/assets/page/__tests__/board.test.ts`, checked 2026-12-20.
- happy-dom's `dataset` gives `false` for `Object.hasOwn(element.dataset, "closed")` while the attribute is there, and `true` for `"closed" in element.dataset`. So the page reads it with `in`, as `drag.ts` does. Source: a probe test in happy-dom under Bun 1.5.0, checked 2026-12-20.

## Follow-ups
- None.

## Next action
None.
