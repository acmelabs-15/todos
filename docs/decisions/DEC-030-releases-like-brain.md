---
id: DEC-030
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-007]
decided: 2026-12-18 by Peter
---
# DEC-030: It installs and releases the way brain does

There are two ways in, as with brain and jev-gate: `todos@todos` from this repository's own marketplace file, and `todos@acmelabs` from the ACMElabs marketplace. Both give the same plugin, the folder `plugin/`.

Changesets raise the version. A merge of `ci: Version Packages` cuts the tag `v<version>` and a GitHub release, and moves the tag `latest`. The entry in the ACMElabs marketplace follows `latest` and names no version, so a release needs a change there only when the plugin gets another name or description, as with DEC-034.

One thing differs from brain: there the repository's root is the plugin. Here that would give every person 669 MB of this repository's development packages, because Claude Code installs the packages of a plugin whose root has a `package.json` and a lockfile, and no setting stops it (RES-007). So the marketplace entry has a `git-subdir` source, which fetches `plugin/` alone.

## Considered options

- The root as the plugin, with the lockfile in Bun's binary form, which Claude Code skips: nobody could review a change to it.
- `skills/todos/` itself as the plugin, with no manifest: Claude Code takes it, but it is not the layout that the plugin documentation describes, and the Claude app was not tried with it.
- Codex, Gemini CLI and Antigravity, which brain also serves: the list needs an artifact with a database on claude.ai, so it is for Claude only, as jev-gate is for Claude Code only.

## Consequences

- The skill's path is `plugin/skills/todos/`.
- What helps contributors can stand at the root, such as `.mcp.json` and `CLAUDE.md`. None of it reaches the people who install.
- The repository, the skill and the plugin are called `todos` (DEC-034).
- DEC-068 replaces the two ways in: todos installs from the ACMElabs marketplace only.
