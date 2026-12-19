---
id: RES-002
status: resolved
outcome: answered
kind: research
from: SPEC-001#14
date: 2026-12-18
---
# RES-002: Does the map draw in a published page?

## Question

The Deps view, called Map then, uses the design system's flow diagram, which works out its layout in a web worker. A published artifact allows fewer sources than a local page. Does the map draw there?

## Answer

Yes, once the page gives the diagram a worker of its own. On its own, the diagram downloads the worker's code from the CDN, and a claude.ai page may not do that. The page now makes a small worker that imports the same code from the CDN, and hands it to the diagram. The map then draws on the real page.

## Findings

- In the local preview the diagram draws its to-dos and arrows. Source: a screenshot of `bun run preview` with the sample list, checked 2026-12-18.
- When the layout fails, the component sends `acme-error` and still offers its list of relationships. Source: the component's contract, design system 0.3.3, checked 2026-12-18.

- On a claude.ai page the diagram said "Could not lay out this diagram". Source: the sample page in Chrome, checked 2026-12-18.
- From another origin the component downloads the worker with `fetch` before it starts it. Source: `dist/chunks/flow-engine-v9nwxtg1.js` in `@acmelabs/design-system-browser` 0.3.3, checked 2026-12-18.
- `configureFlowDiagram({ workerUrl })` takes another address, and a blob address of the page counts as its own. With it the map draws on the real page. Source: the sample page in Chrome, checked 2026-12-18.
- The local preview hid this, because it served the design system from its own origin without a policy. It now serves it from another origin under a policy like claude.ai's, and shows the same failure without the fix. Source: `scripts/preview/preview.ts`, checked 2026-12-18.

## Follow-ups

- None.

## Next action

None.
