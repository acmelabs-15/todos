---
id: RES-019
status: resolved # in-progress | resolved
outcome: answered
kind: task
from: SPEC-001#57 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-20
---
# RES-019: Republish over an open page

## Question
`upgrade` tells the agent to publish a new page over the same artifact (DEC-066). What happens to a page that a person has open at that moment? Does it keep the old code, load the new page, or lose its database? RES-017 left this open.

## Answer
**The open page loads the new version by itself, within about a second, and keeps its database.** The new page subscribes again and hears the next change at once. So an older page stays open only for that second, and the person doesn't have to do anything.

What this means for the skill:

- The agent doesn't have to ask the person to load the page again after an upgrade.
- An action that the person makes in that second can still come from the old page. Its write goes to the same database, and the format doesn't change in a release that only renews the page. When a format changes, the old page writes the old format for that second: that is why a new format only adds names for one release (DEC-066).
- The stamp is written after the publish, so the new page reads the old stamp for a moment. A new page knows the old format, so that changes nothing.

Not tried: a page that is open on a phone, or in a chat beside the artifact. A write that is on its way while the page loads again.

## Findings
- A throwaway page showed its version, when it loaded, each load of its tab (kept in `sessionStorage`), and the live value of `probe/counter` in its database. It declared `db` with one rule, as a list does. Source: https://claude.ai/artifact/MzcT9RBPJpfCR3xZpgbk3s, checked 2026-12-20.
- Version 1 was open in Peter's Chrome at 09:36:37Z, and showed the value 1. Source: the same page in Chrome, checked 2026-12-20.
- Version 2 was published over the same artifact, with the same capabilities. Its version ID says 09:36:44Z. The open tab loaded version 2 at 09:36:45.3Z, and its list of loads had both. Source: the publish result `1797759404-51ab`, and the same page in Chrome, checked 2026-12-20.
- Version 2 still showed the value 1: the database stays when a page is published again, as RES-008 says. Source: the same page in Chrome, checked 2026-12-20.
- An update of `probe/counter` to 2 showed at once in version 2, which had heard 4 answers from the database by then. Source: the same page in Chrome, checked 2026-12-20.

## Follow-ups
- None.

## Next action
None.
