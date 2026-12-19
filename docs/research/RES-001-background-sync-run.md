---
id: RES-001
status: in-progress
kind: research
from: user
date: 2026-12-18
---
# RES-001: Can a background run carry a tick from the page into the doc?

## Question

Can a page start a background Claude run that edits an existing Claude Doc, with nobody there to approve it?

## Answer

Yes for the run itself. A scheduled task with no schedule was started once, with one tick waiting. With no approval it checked the step, set the status and the next step, added the History row and cleared the tick, in about a minute. Whether the page can start that task is still being tested.

## Findings

- A page can create a new Claude Doc, but it cannot read or edit one that exists. Source: the `mcp` capability's type definitions, runtime contract 0.2.111, checked 2026-12-18.
- A page can call the `fire_trigger` tool of the Claude Code Remote connector after the viewer allows it once. Source: the `mcp` capability's instructions, checked 2026-12-18.
- A task created without a permission setting got automatic approval, so its run did not stop for a person. Source: the create response, `permission_mode: auto`, checked 2026-12-18.
- The run dated its History row in UTC, one day ahead of the person's date. The sync prompt must name the person's time zone. Source: the test doc's History table, checked 2026-12-18.
- The run copied "(blocked by T-001.1)" into Next step after T-001.1 was done. The sync prompt must clear finished blockers. Source: the test doc's To-dos table, checked 2026-12-18.

## Follow-ups

- None.

## Next action

Press the test page's button, allow the connector, and confirm the run starts from the page.
