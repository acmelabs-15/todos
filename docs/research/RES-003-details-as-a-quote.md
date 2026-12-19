---
id: RES-003
status: resolved
outcome: answered
kind: research
from: SPEC-001#03
date: 2026-12-18
---
# RES-003: Does Claude Docs keep a quote inside a to-do?

## Question

Details can run over several lines (DEC-016). The reader has to tell them from facts and steps, and a markdown quote would do that. Does a quote come back from Claude Docs the way it went in?

## Answer

Yes. A quote with paragraphs, bold words, links, a bullet list and a numbered list came back with every line behind its `>`, between the facts and the steps. Only characters change: Claude Docs escapes some, and turns a straight apostrophe into a curly one. Since DEC-032 a list has no doc, so nothing uses the quote any more. What still holds is that the design system draws markdown safely.

## Findings

- A to-do with such a quote was exported with the same lines and lists as it was written with. Source: the throwaway test doc, section "Quote test", checked 2026-12-18.
- The export writes `a_b_c` as `a\_b\_c`, and keeps `\<` as it is. Both show the same on the page, because details are drawn as markdown. Source: the same export, checked 2026-12-18.
- A straight apostrophe comes back as a curly one, here and in every other text of a doc. Source: the same export, checked 2026-12-18.
- The whole sample list, with longer details on T-001, reads back as the list it was built from. Source: `plugin/skills/todos/scripts/__tests__/fixtures/exported-doc.md`, a real export, which was deleted with the doc (DEC-032), checked 2026-12-18.
- The design system draws markdown with `acme-markdown`, which shows HTML as text unless it is told to trust it. It adds 29 KB, compressed, to the 245 KB of components that the page loads. Source: the component's contract and the files of design system 0.3.3, checked 2026-12-18.

## Follow-ups

- None.

## Next action

None.
