---
id: DEC-049
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-001#07
evidence: [RES-012]
decided: 2026-12-19 by Peter
---
# DEC-049: Sync with another tracker is automatic or manual, and the page does it

A list that is connected to another tracker has a setting for its sync. With automatic, the tracker is updated when the list changes. With manual, the header has a sync button again, with an indicator. It opens a toggle tip with a button that starts the sync.

Peter decided this, and that the page's own code updates the tracker when it saves a change in its database. So nothing has to watch for a change, which is what no part of claude.ai can do for a chat (RES-010).

The skill also has a script for the sync, for the changes that the page can't bring over. Claude runs it with the access that its user has already: `git` for a brain spec or idea, `gh` for GitHub issues, and Atlassian's `acli` for Jira. Without that access the script changes nothing and says so. So somebody who has the list, the skill and the repository can sync too. Peter proposed it.

Claude learns from the page's note (DEC-036) that a change waits for its sync, and with which source. The note comes with the person's next message, and nothing has to be allowed. It only says what waits, because what a page says is data for Claude. That Claude then syncs is a rule of the skill, and only for a list whose sync is automatic. Peter proposed the note for this.

A sync that failed can be tried again in two places: in the toggle tip of the sync button, and in a message with Retry sync. That message stays until the person closes it. Peter asked for both.

## Considered options

- Only the script: it runs where Claude runs, so a click on the page would wait until Claude works on the list again.
- Only the page: it can't reach files in a repository, and it can't use a connector for a viewer from outside the owner's organization.
- A hook in the plugin: it sees what Claude does and no click on the page. The skill can tell Claude to run the script just as well, and that works in every app.
- One copy: whoever finishes a to-do has to finish the issue too, and putting the list back makes every issue a second time.
- Claude updates the tracker when asked, and the page never does: no change arrives there without a message to Claude.
- A scheduled task: changes arrive late, and each run uses Claude.
