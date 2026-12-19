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

The code follows Ultracite's presets with the same deviations as in brain and jev-gate, so that someone who knows one of these repositories reads the others with ease. Peter chose both over the formatting alone.

Bun's own commands do the work: `bun check` for the types, `bun lint` and `bun fmt`. They replaced `tsc`, Oxlint and Oxfmt when Bun 1.5 brought them. They found the same problems in this code, in about a third of the time, and the project needs two packages less. All three are part of `bun run check` and of CI.

- `oxlint.config.ts` holds the lint rules and gives the reason for each deviation. Two are this repository's own: tests may use `!` and fakes without `await`, and `page.ts` may use a function above the place that defines it, because its parts call each other. `oxlint` stays installed, because the preset is written with it.
- The rules that need types run too. They find a promise that nobody waits for, or a case that a `switch` forgot. The noisy ones are off, each with its reason.
- `bunfig.toml` holds the format. It is the one of the preset, but `bun fmt` also sorts the names in an import and keeps a short union of types on one line.

## Considered options

- Keep Oxlint, Oxfmt and `tsc`: they work the same and take longer, with packages of their own.
- Move the lint rules into `bunfig.toml`: it can't build on a preset, so some 390 rules would have to be listed here and kept in step by hand.

## Consequences

- `bun lint` has no rules on JSDoc comments, so those of the preset are off.
- The tests of the page that need a document say so in their first line, which gives them happy-dom.
- The formatter leaves out the built files of the packages in the page's vendor folder (DEC-026, DEC-042), the page's HTML, whose `{{name}}` it would change, and every markdown file.
- The page finds its own elements with `part`, which names the one that is missing. Before, a missing one showed up later as an error about `null`.
