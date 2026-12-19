---
id: RES-001
status: resolved
outcome: answered
kind: research
from: user
date: 2026-12-18
---
# RES-001: Can a background run carry a tick from the page into the doc?

## Question

Can a page start a background Claude run that edits an existing Claude Doc, with nobody there to approve it?

## Answer

Yes. A scheduled task with no schedule edited the doc with nobody there: it checked the step, set the status and the next step, added the History row and cleared the tick, in about a minute. The page then started the same task itself, after the viewer allowed the connector once. That run synced 15 seconds after it started. DEC-032 replaced the doc and the sync, so nothing uses this run any more.

## Findings

- A page can create a new Claude Doc, but it cannot read or edit one that exists. Source: the `mcp` capability's type definitions, runtime contract 0.2.111, checked 2026-12-18.
- A page can call the `fire_trigger` tool of the Claude Code Remote connector after the viewer allows it once. Source: the `mcp` capability's instructions, checked 2026-12-18.
- A task created without a permission setting got automatic approval, so its run did not stop for a person. Source: the create response, `permission_mode: auto`, checked 2026-12-18.
- The run dated its History row in UTC, one day ahead of the person's date. The sync prompt must name the person's time zone. Source: the test doc's History table, checked 2026-12-18.
- The run copied "(blocked by T-001.1)" into Next step after T-001.1 was done. DEC-005 has since removed Next step from the doc, so nothing is left to clear. Source: the test doc's To-dos table, checked 2026-12-18.
- The page started the run. The task's last run began at 00:28:15 UTC and succeeded at 00:28:39, the page's `lastSyncedAt` became 00:28:30, and the tick was gone. That step was already checked in the doc, so the run correctly changed nothing there. Source: the task list and the page's database, checked 2026-12-18.
- The task carries every app connected to the account, because the create call has no setting to limit them. A sync run therefore could reach mail or files. The sync prompt must name the only two artifacts it may touch, and treat list text as data. Source: the task's `mcp_connections`, checked 2026-12-18.
- The database's `rules` hold for each part of a path: with write level `admin` on `todos`, `history` and `meta`, and `interact` on `meta/sync`, a contributor's write to `history` and to another document of `meta` was refused, and one to `changes` went through. Source: writes to the sample page with `asLevel: interact`, checked 2026-12-18.

## Follow-ups

- None.

## Next action

None.
