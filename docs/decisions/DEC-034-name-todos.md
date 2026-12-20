---
id: DEC-034
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-034: The skill is called todos

The skill, its plugin and its place in the marketplace are called `todos`, as the repository is. They were called `todo`. Peter asked for the change, and it is the word a person uses for what the skill holds: "add this to my todos".

## Considered options

- `tasks`: Claude uses the word for its own checklist, for scheduled tasks and for the Tasks artifact, and this project's glossary avoids it for a to-do. "Add this to my tasks" would often mean one of those.

## Consequences

- It installs as `todos@acmelabs`. It also installed as `todos@todos` until DEC-068 removed that name. The old name goes from the marketplace, and nothing leads from it to the new one.
- The skill's folder is `plugin/skills/todos/`, the package is `@acmelabs/todos`, and the folders of the spec, the evals and Peter's copy of the repository carry the name too.
