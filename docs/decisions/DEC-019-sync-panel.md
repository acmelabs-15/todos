---
id: DEC-019
status: superseded by DEC-032
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-019: The sync state is a button that opens a panel

The header shows the sync state as an outlined button with a dot and a word, such as Synced. A phone shows only the dot. When a sync failed, the dot is red and the word is "Sync failed". A click opens the design system's toggle tip with the status as a badge, the time of the last sync, and how many steps still have to go into the doc. Peter asked for this instead of a line of text with the time.

The panel has a button only when it does something: Sync now while steps wait for their 20 seconds, and Resync after a sync failed. Its close button is an x in the header, as in the drawers, so that the one button below stands alone. The toggle tip brings a close button of its own at the bottom, which the page hides. A sync has failed when the run could not start, when the run says so itself with `failedAt` in the page's database, or when it has not finished after 5 minutes. A message in the corner then says so, because nobody opens a panel to find out that something is wrong. It stays until the person presses Resync or closes it, and it also goes when the list syncs again by another way, because it would no longer be true. Peter asked for this instead of an alert over the list, which pushed the list down.

## Considered options

- A button that syncs at any time: with no steps to bring into the doc a run has nothing to do, because whoever changes the doc also updates the page. Peter agreed to leave it out.
