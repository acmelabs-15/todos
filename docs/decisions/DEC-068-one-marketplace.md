---
id: DEC-068
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-007]
decided: 2026-12-20 by Peter
---
# DEC-068: todos installs from the ACMElabs marketplace only

DEC-030 gave todos two ways in, as brain and jev-gate have: `todos@todos` from this repository's own marketplace file, and `todos@acmelabs` from the ACMElabs marketplace. No record named a reason for the second way beyond installing straight from the repository. Peter decided that the repository is a plugin only, listed in the ACMElabs marketplace, and drops its `marketplace.json` in `.claude-plugin/`.

This replaces the two ways in of DEC-030. The rest of it stays: `plugin/` is the plugin, the ACMElabs entry fetches that folder alone with a `git-subdir` source that follows the tag `latest` (RES-007), and changesets raise the version.

## Considered options

- Keep both ways in: two install names to support, and `version:sync` keeps two manifests in step.

## Consequences

- One release goes out first with the file still there: its marketplace entry says that todos has moved, and its notes give the commands (task 60). Without it, people on `todos@todos` would never see a release that tells them, because their update fails once the file is gone.
- After that release, people on `todos@todos` get no more updates. The README tells them how to move.
- The Claude app can't add this plugin alone from `acmelabs-15/todos` anymore. `acmelabs-15/marketplace` still works there.
- `version:sync` writes the plugin's manifest alone, and `bun run validate` checks `plugin/` alone.
- A branch is tried before a release with `claude --plugin-dir plugin/`.
- Whether brain and the other ACMElabs repositories do the same, and whether one shared ACMElabs rule says so, is Peter's to decide.
