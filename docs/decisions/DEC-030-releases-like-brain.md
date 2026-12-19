---
id: DEC-030
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-030: It installs and releases the way brain does

The repository's root is the plugin. It also holds its own marketplace file, so people can install `todo@todo` straight from here, and the ACMElabs marketplace lists the same plugin as `todo@acmelabs`. Peter asked for both, as in brain and jev-gate.

Changesets raise the version. A merge of `ci: Version Packages` cuts the tag `v<version>`, a GitHub release, and moves the tag `latest`. The entry in the ACMElabs marketplace follows `latest` and names no version, so a release needs no change there.

Considered:

- Only `skills/todo/` as the plugin, through a `git-subdir` source: people would get fewer files, but the two ways in would no longer be the same plugin, and it would be the only ACMElabs plugin that works this way.
- Codex, Gemini CLI and Antigravity, which brain also serves: the list needs Claude Docs, artifacts and scheduled tasks on claude.ai, so it is for Claude only, as jev-gate is for Claude Code only.

## Consequences

- The records, the tests and the evals come along with an install, unread and unused.
- A plugin starts whatever MCP server its root names in `.mcp.json`. The design system's server is only for work on the page, so `bun run design-system` adds it for a contributor instead.
- `CLAUDE.md` stands in `.claude/`, because the strict check of the plugin refuses one at the root. Claude Code reads it there too.
- The repository is called `todos`. The skill and the plugin are called `todo`.
