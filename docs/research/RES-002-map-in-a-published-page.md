---
id: RES-002
status: in-progress
outcome: partial
kind: research
from: SPEC-001#14
date: 2026-12-18
---
# RES-002: Does the map draw in a published page?

## Question

The Map view uses the design system's flow diagram, which works out its layout in a web worker. A published artifact allows fewer sources than a local page. Does the map draw there?

## Answer

Unknown until a real page is published. In the local preview it draws. The answer is enough when a published page shows the arrows, or shows why it can't and what the person sees instead.

## Findings

- In the local preview the diagram draws its to-dos and arrows. Source: a screenshot of `bun run preview` with the sample list, checked 2026-12-18.
- When the layout fails, the component sends `acme-error` and still offers its list of relationships. Source: the component's contract, design system 0.3.3, checked 2026-12-18.

## Follow-ups

- None.

## Next action

Publish the sample page for checkpoint 06, open Map, and read the console.
