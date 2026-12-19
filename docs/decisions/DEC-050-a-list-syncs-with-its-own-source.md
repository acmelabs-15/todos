---
id: DEC-050
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-001#10
evidence: [RES-012]
decided: 2026-12-19 by Peter
---
# DEC-050: A list syncs only with the source that it came from

A list knows its source, and a sync changes that source in the way that fits it:

| Source | How it is changed |
|---|---|
| GitHub issues | The issues themselves |
| Jira | The issues themselves |
| A brain spec or a brain idea | Its Markdown files in the repository, on a branch with a pull request |

A brain spec or idea never becomes a GitHub issue. Peter decided this, because brain keeps both in files beside the code. A list has one branch and one pull request. Later changes go to the same one as long as it is open, so that not every click makes a new one. A person merges it.

## Considered options

- Sync a brain spec with GitHub issues too: then the spec stands in two places, and nobody knows which one is right.
- Commit to the main branch: no review, and many repositories refuse it.
