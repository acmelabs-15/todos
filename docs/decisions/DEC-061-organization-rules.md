---
id: DEC-061
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-061: The organization's rules protect main

The rules for `main` stand in the settings of the acmelabs-15 organization, not in this repository. A change comes in through a pull request, is merged as one commit, and only once the shared checks pass: types, lint, format and tests. Nobody can push to `main`, force a push or delete it, and there are no exceptions. No approval is needed, because GitHub doesn't let anyone approve their own pull request.

The shared checks are one workflow for every repository, [Shared checks](https://github.com/acmelabs-15/.github/blob/main/.github/workflows/check.yml) in acmelabs-15/.github. Each check is Bun's own command, unless `package.json` has a script named `typecheck`, `lint`, `format:check` or `test`.

They run on a branch that is up to date with `main`, so what gets merged is what was checked. This repository needs no rule of its own: its `test` script also runs the checks that only it has, of the records, the skill and the versions.

Peter wanted these rules to apply to every repository by themselves, so one place holds them. His GitHub plan includes rules for a whole organization.

## Considered options

- A config file in each repository, applied by a tool such as gh-infra or the Settings app: GitHub reads no such file by itself, so a tool would need administration rights on the repositories.
- Branch protection in each repository: it would have to be set up again for every new one.

## Consequences

- `main` has one commit for each pull request. A commit that a record names can be gone from `main`, and GitHub still shows it in its pull request.
- The rules don't delete a merged branch. That is a setting of each repository.
- The release pull request needs a click on "Approve workflows to run" on GitHub before its checks run.
- A release can't be changed after it is out, and neither can its version tag. `latest` still moves.
