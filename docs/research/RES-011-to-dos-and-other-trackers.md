---
id: RES-011
status: resolved
outcome: answered
kind: research
from: IDEA-001#06
date: 2026-12-19
---
# RES-011: How a to-do compares with a Jira issue, a GitHub issue, a brain spec and a brain idea

## Question

How does each fact of a Jira issue, a GitHub issue, a brain spec and a brain idea become a fact of a to-do, and which columns does a CSV file need so that Jira can take it? The answer is enough when each fact of the list format has its match or its loss for all four sources, and for the file.

## Answer

All four have a title, a state and blockers, and three of them have something under an issue that can be a step. `plugin/skills/todos/references/other-trackers.md` has the match for each fact. These have none everywhere: a priority in GitHub, in a spec and in an idea, a due date in a spec and in an idea, and "started" in GitHub. An assignee, a sprint, points and comments have no place in a to-do.

The CSV file for Jira has a row for the list, each to-do and each step, with the columns of Jira's own export (DEC-052).

## Findings

- GitHub's REST API can view, add and remove what an issue is blocked by. Source: https://docs.github.com/en/rest/issues/issue-dependencies, checked 2026-12-19.
- Atlassian's MCP server lets Claude search, create and edit Jira issues, move them to another status, and link two of them. Source: https://developer.atlassian.com/cloud/rovo-mcp/preview/tools/ and https://support.atlassian.com/atlassian-rovo-mcp-server/docs/supported-tools/, checked 2026-12-19.
- Jira takes a CSV file with one row for each issue. Only the column `Summary` has to be there. `Work item ID`, `Work type` and `Parent` make sub-tasks, and a parent stands before its children. Something with several values, such as labels, has one column for each value, all with the same name. The person says in the import which form the dates have. Source: https://support.atlassian.com/jira-cloud-administration/docs/import-data-from-a-csv-file/, checked 2026-12-19.
- A status in the file can only become one that the Jira project has. A priority can be made new. Source: https://support.atlassian.com/jira-cloud-administration/docs/import-data-from-a-csv-file/, checked 2026-12-19.
- Jira's new import takes links such as "is blocked by" when the file has a column for the work item ID. It needs an administrator. Source: https://support.atlassian.com/jira-software-cloud/docs/mapping-csv-data-to-jira-fields/, checked 2026-12-19.
- Somebody who is no administrator can import a CSV file too, but is reported to get no links, unless the project's screen for new issues has them. Source: https://jira.atlassian.com/browse/JRACLOUD-61726 and https://community.atlassian.com/forums/Jira-questions/CSV-Import-but-no-option-of-issue-key-or-issue-ID-to-map-issues/qaq-p/2903124, checked 2026-12-19.
- A CSV file that Jira exports has columns such as `Summary`, `Issue key`, `Issue id`, `Issue Type`, `Status` and `Priority`, and one column `Outward issue link (Blocks)` for each link. So the names differ from the ones that the guide for the import has now. Source: https://jira.atlassian.com/browse/JRACLOUD-61244 and https://community.atlassian.com/t5/Jira-questions/When-exporting-JIRA-search-results-to-csv-linked-issues-column/qaq-p/643231, checked 2026-12-19.
- A brain spec has its tasks as rows in `tasks/plan.md`, with a status and what blocks each, and one block per task in `tasks/todo.md` with the acceptance criteria as a checklist. Source: `specs/SPEC-001-todos-skill/tasks/`, checked 2026-12-19.
- A brain idea has its questions as rows of a map, with a status, what blocks each, and a result. Source: `docs/ideas/IDEA-001-export.md`, checked 2026-12-19.
- Jira gives each imported issue a new key of the project, such as CSV-1, and not the one in the file. The ID in the file connects a child with its parent. It "can be any number", and no two rows have the same. Source: https://support.atlassian.com/jira/kb/keep-issue-parent-child-mapping-during-csv-import-to-jira-cloud/, checked 2026-12-19.
- An epic can be the parent of tasks, and a task of sub-tasks, in one file. The rows go from the top level down. Source: https://support.atlassian.com/jira/kb/keep-issue-parent-child-mapping-during-csv-import-to-jira-cloud/, checked 2026-12-19.
- No column of a CSV file fills in the history of an issue. Jira's import of a JSON file has a `history` with the author, the time, and the old and the new value. The guide for Jira Cloud shows it too. Source: https://support.atlassian.com/jira-cloud-administration/docs/import-data-from-a-csv-file/ and https://confluence.atlassian.com/servicedeskcloud/importing-data-from-json-1097176631.html, checked 2026-12-19.
- A comment in the file gets the reporter and the time of the import, unless it names an Atlassian account ID and a time. Source: https://confluence.atlassian.com/jirakb/how-to-import-comments-with-author-and-date-using-the-csv-importer-1489144944.html, checked 2026-12-19.
- Jira gives an issue two IDs: a key to read, such as ABC-2, and a plain number, such as 10038. Parents, links and sub-tasks name both. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- A link of the type Blocks stands under the issue as "blocks", with the issues that it blocks. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- A status has a category beside its name: the one of In Progress is `indeterminate`. So an import can go by the category, also when a project has statuses with names of its own. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- The XML export has no history, although the issue has one on its page. It names the sub-tasks only by their IDs, and not by their titles. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- The type of the issue is Story and not Task. It has facts that a to-do has no place for: a reporter, an assignee, a sprint, a start date, story points, a fix version and an attachment. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- The description is HTML there. A to-do has Markdown. Source: the XML export of one issue in a test project of Peter's on Jira Cloud, checked 2026-12-19.
- The CSV export of all fields has the columns `Summary`, `Issue key`, `Issue id`, `Issue Type`, `Status`, `Priority`, `Due date`, `Labels`, `Description`, `Inward issue link (Blocks)`, `Outward issue link (Blocks)`, `Parent`, `Parent key`, `Parent summary`, `Status category` and more. Source: the CSV export of a test project of Peter's on Jira Cloud, with 36 issues, checked 2026-12-19.
- `Parent` has the number of the parent and `Parent key` its key. Both name the same issue in all 35 rows that have a parent. Source: the CSV export of a test project of Peter's on Jira Cloud, with 36 issues, checked 2026-12-19.
- Each link stands in the file twice, as an inward one at the issue that is blocked and as an outward one at the blocker. Both name the key. A column stands there once for each link of the issue with the most. Source: the CSV export of a test project of Peter's on Jira Cloud, with 36 issues, checked 2026-12-19.
- A description is in Jira's own markup: `*Heading*` for bold words and `* ` for a list. A date is `27/Nov/26 12:00 AM`. Source: the CSV export of a test project of Peter's on Jira Cloud, with 36 issues, checked 2026-12-19.
- The type under a story is called Task in one test project and Subtask in another one, and Sub-task in Jira's guides. So an import goes by the parent and not by the name of the type. Source: two exports of Peter's test projects on Jira Cloud, checked 2026-12-19.
- The HTML export names linked issues without saying which one blocks the other. So it is no good source for a list. A link can also lead to an issue of another project. Source: the HTML export of a test project of Peter's, checked 2026-12-19.
- Jira Cloud's page for an import offers CSV, Trello and JSON. It is in the settings for administrators. Source: the page External system import of a Jira Cloud site, opened and not used, checked 2026-12-19.
- Two people report trouble with Jira Cloud's JSON import: it left out the history without a word, and an epic has to be named by a key that it already has in Jira. Source: https://community.atlassian.com/forums/Jira-questions/JSON-imports-with-history-data/qaq-p/3222287 and https://community.atlassian.com/t5/Jira-Software-questions/What-is-the-correct-way-to-attach-Epic-Links-to-issues-in-Jira/qaq-p/962297, checked 2026-12-19.
- A page of claude.ai can read the ID of its own artifact: it is the first part of the address that the page runs at, before `.frame.claudeusercontent.com`. A link of the form `https://claude.ai/artifact/<ID>` opens the artifact. Source: an artifact made to test it, opened in Chrome, checked 2026-12-19.
- The page's database has no number for itself or for a document. A document has the name that it was given, and a version that goes up. Source: the types of the `db` capability, runtime contract 0.2.111, checked 2026-12-19.
- GitHub lists what blocks an issue, and what it blocks, as issues with a title, a state, labels and a milestone with `due_on`. Source: https://docs.github.com/en/rest/issues/issue-dependencies, checked 2026-12-19.
- GitHub lists the sub-issues of an issue, and its parent. Each comes as an issue with everything that one has. Source: https://docs.github.com/en/rest/issues/sub-issues, checked 2026-12-19.
- Jira's default priorities are Highest, High, Medium, Low and Lowest, and an administrator can change them. Source: https://community.atlassian.com/learning/lesson/configure-jira-system-fields, checked 2026-12-19.
- Every status of Jira belongs to one of three categories, To Do, In Progress or Done, and nobody can rename those. Source: https://community.atlassian.com/t5/Jira-articles/Jira-Image-of-the-Day-Using-Status-Categories/ba-p/2802077, checked 2026-12-19.

## Follow-ups

- Does Jira's CSV import take its own markup in a description, as its export writes it? It has to be tried.

## Next action

None.
