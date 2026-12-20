---
id: DEC-069
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: []
decided: 2026-12-20 by Peter
---
# DEC-069: The marketplace plugin is on in this repository

`.claude/settings.json` turns on `marketplace@acmelabs`, so every agent that works on this repository in Claude Code gets its `publishing-plugins` skill. That skill holds the rules for a plugin repository of the ACMElabs marketplace, such as the one DEC-068 follows. The file already names the ACMElabs marketplace, for `brain@acmelabs` (DEC-063). Like DEC-063, it is about how people work on the repository, so it belongs to no spec.

The setting turns the plugin on, but it does not install it. Each person installs it once in the repository with `claude plugin install marketplace@acmelabs --scope project`. Until then, Claude Code reports that the plugin "is on in project settings but isn't installed here" (code.claude.com, plugins/loading.md and plugins/troubleshooting.md). A trial in a throwaway config folder on 2026-12-20, with Claude Code 2.1.345, showed no plugin before that command and `marketplace@acmelabs` 0.1.1 on at project scope after it, with `publishing-plugins`. The settings file did not change.

## Considered options

- The plugin in each contributor's own settings: an agent in a checkout without it would not see the rules.
