---
id: DEC-009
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
# DEC-009: Tests stand beside the code they test

A test lives in a `__tests__` folder next to the file it tests, with the same name and `.test.ts` at the end: `scripts/documents.ts` is tested by `scripts/__tests__/documents.test.ts`. Peter chose this over one `tests/` folder at the root, so that a file's tests are found without a search.

## Consequences

- The skill's folder holds its tests. A plugin install copies the plugin's whole folder, so it brings them along, unread and unused: 39 files, about 180 KB. None of the 26 skills of addyosmani/agent-skills does that. A packaged `.skill` file leaves them out.
- What several tests share stands in `plugin/skills/todos/scripts/__tests__/fixtures/`.
