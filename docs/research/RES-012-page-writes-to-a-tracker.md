---
id: RES-012
status: in-progress
outcome: partial
kind: research
from: IDEA-003#01
date: 2026-12-19
---
# RES-012: Whether the page can change a Jira or a GitHub issue itself

## Question

Can the page's own code update an issue when a person changes a to-do, what does the person approve, and what happens on a shared page? The answer is enough when it was tried once with a real issue.

## Answer

By the documentation, yes. The page calls the connector of whoever looks at it. Not tried yet.

## Findings

- A page can call a connector of its viewer, also to change something, such as an issue. claude.ai asks the viewer before the first call. Source: https://code.claude.com/docs/en/artifacts.md, checked 2026-12-19.
- The answer is remembered for that page. Only an organization can require an approval for each call of a tool. Source: https://support.claude.com/en/articles/17153992, checked 2026-12-19.
- A page with a connector can have a public link. For somebody without a sign-in, or from outside the owner's organization, the page shows and its connector calls don't run. Source: https://code.claude.com/docs/en/artifacts.md, checked 2026-12-19.
- An older help page says the opposite, that a page with connected apps can't be shared outside the organization. Source: https://support.claude.com/en/articles/9547008-publishing-remixing-and-sharing-artifacts, checked 2026-12-19.
- The page can call only a connector of the claude.ai account, and no MCP server that stands in a file on a computer. Source: https://code.claude.com/docs/en/artifacts.md, checked 2026-12-19.
- When a call that changes something fails without an answer, it may still have worked. The page must read the issue before it tries again. Source: the types of the `mcp` capability, runtime contract 0.2.111, checked 2026-12-19.
- An open page can read a connector again by itself, every 30 seconds at most, and not while it is hidden. Source: the types of the `mcp` capability, runtime contract 0.2.111, checked 2026-12-19.
- GitHub's own MCP server can change issues, sub-issues and what blocks an issue. Source: https://raw.githubusercontent.com/github/github-mcp-server/v2.0.0/README.md, checked 2026-12-19.
- Every open page hears a change of the database. So if each of them updated the tracker on hearing it, two open pages would update it twice. The page where the person made the change can do it alone. Source: RES-008 and this repository's `claude.ts`, checked 2026-12-19.
- Claude's own changes don't go through the page, so with no page open nobody updates the tracker, unless Claude does it itself. Source: DEC-032, checked 2026-12-19.

- `git` changes files and no GitHub issue. Issues need the API, which `gh` uses with the sign-in that somebody has already. In a claude.ai chat `gh` has the REST API for the repositories that the chat was given, and not GraphQL. Source: `gh` in this chat's shell, checked 2026-12-19.
- Atlassian has a command line tool, `acli`. It signs in through the browser or with a token, and can create, edit, move and link Jira work items. Source: https://developer.atlassian.com/cloud/acli/guides/how-to-get-started/ and https://developer.atlassian.com/cloud/acli/changelog/, checked 2026-12-19.
- The shell of this chat reaches `atlassian.net`, and not the place where `acli` is downloaded from (403). Source: requests from the shell, checked 2026-12-19.
- A click on the page can hand something to the chat beside it, after the person confirms it. So a sync button can ask Claude to run the script when the page can't sync itself. Source: RES-010, checked 2026-12-19.
- A chat that is linked to a computer, also from the phone, can change files in a folder that is connected there. Its commands run in a Linux workspace of their own on that computer, without the person's sign-ins: `git push` was refused, and `gh` and `acli` are not there. Source: the shell on Peter's Mac, checked 2026-12-19.
- The workspace of the chat itself can make a branch and a pull request in a repository that the chat was given, with no computer. Source: this repository's pull requests 1 to 12, checked 2026-12-19.

## Follow-ups

- Can the Claude of somebody else read and change the database of a list that was shared with them, also with a public link? The script needs that.
- Does the GitHub connector of claude.ai have the same tools as GitHub's own server? Peter's account lists one that is not connected.

## Next action

Wait until Peter takes IDEA-003 up again. Once he has connected GitHub, try it with a throwaway page and a throwaway issue: change the issue, its state and what blocks it, and count the approvals.
