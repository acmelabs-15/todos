---
id: DEC-066
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: [RES-017, RES-008, RES-019]
decided: 2026-12-20 by Peter
---
# DEC-066: The skill upgrades an older list before anything else

A new release of the skill can draw the list another way, and a later one can store it another way. A page that an older release published keeps its old page and its old documents. Peter decided that the skill notices such a list and brings it up to date before it does anything else, and that a script does all of it, so that the agent only follows what the script says.

The page is built from the list, so it is built again and not changed in place. The database stays as it is: its documents change only when their format does, step by step from the stored format to the current one, as other systems migrate stored data (RES-017). Such a step is not a person's action, so it writes no History entry, as a restore writes none.

A document `meta/stamp` holds the list's format, a whole number, and a fingerprint of its page. The fingerprint comes from the files that the page is built from, and not from the built page, so that neither the list's title nor the version of Bun changes it. A list without a stamp has format 1 and a page from before the stamp, and so has one whose format is not a whole number from 1, so that `upgrade` writes a right stamp. Before anything else, the agent runs `upgrade`. It says that the list is up to date, that the page has to be published again, that the documents have to change first, or that the list is newer than this skill, which then changes nothing and asks for the newest release. The page is published again only when its fingerprint differs, so a release that changes only the skill's words republishes nothing. `change` and `restore` refuse a list that `upgrade` hasn't brought up to date. Commands that only read still work. `page` makes a new list, and writes its first stamp.

A page built from now on also checks the format, and writes nothing to a list whose format is newer than it knows. Older pages can't, so for one release a new format only adds names and doesn't rename or remove one; `update` keeps names that a page doesn't know (RES-008).

This replaces the rule in `SKILL.md` that renewed a page only when the person asked for the newest one. No decision recorded that rule; it came in with an audit (ba73774).

## Considered options

- A codemod that changes the old page's HTML: the page is generated, and nobody edits it by hand, so building it again is simpler and safer.
- Writing every document again with the new page: it changes nothing while the format stays the same, makes a new version of each document, and races the person on the open page.
- Republishing after every release: simpler, but a release that doesn't change the page would publish a page that looks the same into each list's history.
