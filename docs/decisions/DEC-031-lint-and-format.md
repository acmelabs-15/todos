---
id: DEC-031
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
# DEC-031: The code follows the lint and format rules of the ACMElabs repositories

Oxlint and Oxfmt run with Ultracite's presets and the same deviations as in brain and jev-gate, so that someone who knows one of these repositories reads the others with ease. Both are part of `bun run check` and of CI. Peter chose both over the formatting alone.

`oxlint.config.ts` and `oxfmt.config.ts` give the reason for each deviation. Two are this repository's own: tests may use `!` and fakes without `await`, and `page.ts` may use a function above the place that defines it, because its parts call each other.

## Consequences

- The formatter leaves out the built files of the packages in the page's vendor folder (DEC-026, DEC-042), the page's HTML, whose `{{name}}` it would change, and every markdown file.
- The page finds its own elements with `part`, which names the one that is missing. Before, a missing one showed up later as an error about `null`.
