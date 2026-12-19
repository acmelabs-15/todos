---
id: RES-007
status: resolved
outcome: answered
kind: research
from: SPEC-001#09
date: 2026-12-18
---
# RES-007: What a plugin install brings along

## Question

Which files and packages land on a person's machine when the plugin is the repository's root, and how can they get only the skill?

## Answer

The whole root, and every package in the lockfile. A plugin in a folder of its own, without a `package.json`, brings only that folder.

## Findings

- Claude Code 2.1.353 installed the plugin from the root into an empty configuration, with `node_modules` in it: 669 MB. Nearly all of it is the design system's packages, which only work on the page needs. Source: `claude plugin install` from a local marketplace, and the size of the plugin cache, checked 2026-12-18.
- It installs packages when the plugin's root has both a `package.json` and a lockfile it can read, and no setting turns that off. A `bun.lockb` is skipped. Source: https://code.claude.com/docs/en/plugins/loading.md, "Node.js package dependencies", checked 2026-12-18.
- A `git-subdir` source fetches one folder of a repository, and takes a `ref`. It works in Claude Code and, for a public repository, in marketplaces that claude.ai reads. Source: https://code.claude.com/docs/en/plugins/marketplace-reference.md and https://support.claude.com/en/articles/13837433, checked 2026-12-18.
- `claude plugin validate --strict` refuses a `CLAUDE.md` at a plugin's root. Source: the command's output, checked 2026-12-18.

## Follow-ups

- None.

## Next action

None.
