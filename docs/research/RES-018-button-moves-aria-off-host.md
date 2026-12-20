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

An `acme-button` takes `role` and eight `aria-*` attributes off its own element as soon as it is in the page, and writes them on the native button inside its shadow root. Its own `getAttribute` and `hasAttribute` still answer from that state, so a script reads `"false"`, but a selector in the page's styles finds no attribute on the element. So the page's styles can't select a design-system button by `aria-expanded`, `aria-label`, `role` or the other six. The lane's button now carries `data-closed`, as a column's heading carries `data-collapsed`, and the style turns the arrow from that.

## Findings

- When one of `role`, `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-autocomplete` or `aria-activedescendant` is written on a connected element, the element keeps the value and removes the attribute with `Element.prototype.removeAttribute.call(this.host, name)`. Source: `node_modules/@acmelabs/design-system/dist/shared/semantic-element.js:3`, `:108` and `:158`, version 0.3.3, checked 2026-12-20.
- The element's `getAttribute` and `hasAttribute` answer from the kept value for those names, so a script and a test can't see that the attribute is gone. Source: the same file, `:276` to `:282`, checked 2026-12-20.
- The contract of `acme-button` in the design system's MCP lists these overrides as inherited from `AcmeSemanticElement`, but says nothing about the attribute leaving the element. Source: `get_component` for `acme-button`, version 0.3.3, checked 2026-12-20.
- In the preview in headless Chrome, a lane's button has no `aria-expanded` on its element (`Element.prototype.getAttribute` gives `null`), and the native button inside has `"false"` once the lane is closed. With `data-closed`, the arrow's computed transform is `matrix(0, -1, 1, 0, 0, 0)`, a turn of -90 degrees, in the table's heading and in the lane bar; with reduced motion the transition is `0s` and it still turns. Source: the preview of the sample list, checked 2026-12-20.
- happy-dom loads no design system in the tests, so the attribute stays there and a test of `aria-expanded` passes on the broken page. The tests check `data-closed`. Source: `plugin/skills/todos/assets/page/__tests__/board.test.ts`, checked 2026-12-20.

## Follow-ups
- None.

## Next action
None.
