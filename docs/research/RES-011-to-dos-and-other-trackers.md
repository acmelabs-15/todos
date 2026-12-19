---
id: RES-011
status: in-progress
outcome: partial
kind: research
from: IDEA-001#06
date: 2026-12-19
---
# RES-011: How a to-do compares with a Jira issue, a GitHub issue, a brain spec and a brain idea

## Question

Which facts of a to-do have a match in Jira, GitHub issues, a brain spec and a brain idea, in both directions, and what gets lost? The answer is enough when each fact of the list format has its match or its loss for all four, and when it is known how Claude reads and writes each one.

## Answer

Partial. All four have a title, a state and blockers. How Claude writes each one, and what gets lost, is not complete.

## Findings

- GitHub's REST API can view, add and remove what an issue is blocked by. Source: https://docs.github.com/en/rest/issues/issue-dependencies, checked 2026-12-19.
- Atlassian's MCP server lets Claude search, create and edit Jira issues, move them to another status, and link two of them. Source: https://developer.atlassian.com/cloud/rovo-mcp/preview/tools/ and https://support.atlassian.com/atlassian-rovo-mcp-server/docs/supported-tools/, checked 2026-12-19.
- In Jira Cloud, a CSV import can keep parents and children. Links between issues, such as "blocks", are reported to need a Jira admin. So a file loses the blockers for most people, and a connector doesn't. Source: https://support.atlassian.com/jira/kb/keep-issue-parent-child-mapping-during-csv-import-to-jira-cloud/ and https://jira.atlassian.com/browse/JRACLOUD-61726, checked 2026-12-19.
- A brain spec has its tasks as rows in `tasks/plan.md`, with a status and what blocks each, and one block per task in `tasks/todo.md` with the acceptance criteria as a checklist. Source: `specs/SPEC-001-todos-skill/tasks/`, checked 2026-12-19.
- A brain idea has its questions as rows of a map, with a status, what blocks each, and a result. Source: `docs/ideas/IDEA-001-export.md`, checked 2026-12-19.

## Follow-ups

None.

## Next action

Compare each fact of `references/list-format.md` with the four, one by one. Read how statuses, priorities and due dates work in Jira and in GitHub issues first.
