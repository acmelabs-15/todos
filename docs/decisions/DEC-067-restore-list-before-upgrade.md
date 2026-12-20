---
id: DEC-067
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-017]
decided: 2026-12-20 by Peter
---
# DEC-067: Restore brings back a lost meta/list before the upgrade

DEC-066 lets nothing change a list before `upgrade` has brought it up to date. That left one list with no way back: an older one, with no `meta/stamp`, whose `meta/list` is gone. `upgrade` needs `meta/list`, and `restore` refused until `upgrade` had run. Peter decided that `restore` may bring back `meta/list` from its backup before `upgrade`, when `meta/list` is gone, and nothing else.

This changes one rule of DEC-066: `restore` refuses a list that isn't up to date, except to bring back `meta/list` alone. Then `upgrade` runs as usual, and a second `restore` brings back what else is damaged. A list that is up to date, with its stamp, keeps the whole restore, as before.

## Considered options

- Any document before `upgrade`, when `meta/list` is gone: a simpler rule, but it can write documents in an older format before the format steps run.
- Keep DEC-066 as it is: the person loses that list, or repairs `meta/list` by hand.

## Consequences

- `restore` on such a list writes `meta/list` alone, with its backup when it is an older version, and says that `upgrade` comes next. It refuses IDs there, and names a `meta/list` that has no backup.
- A list that is newer than the skill is still refused, also without `meta/list`.
