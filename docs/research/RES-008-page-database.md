---
id: RES-008
status: resolved
outcome: answered
kind: research
from: user
date: 2026-12-18
---
# RES-008: What a page's database can do, and who can change it

## Question

Can one place hold the list, so that a change by the person, by Claude in a chat or by Claude in a voice call shows everywhere at once, with no permission to give?

## Answer

Yes, the database that claude.ai keeps with the page. The page reads and writes it at once and without asking. Claude changes it with a tool, also when a voice call asks for it, and also from a new chat. The open page shows such a change by itself. A doc can't be that place, because a page can neither read nor edit a doc that exists.

## Findings

- A voice call has no tool of its own for the database. It passes the request on to the chat it belongs to, and that chat makes the change. Peter saw it on the open page "instantly", and nothing asked for a permission. Source: two changes to T-005 of the sample page by voice, checked 2026-12-18.
- A new chat with only the page's link, and without the skill, changed the same to-do by voice. It read the notice in the database and said that the skill was missing. It wrote no History row. Source: version 10 of `todos/T-005`, and the chat's words that Peter passed on, checked 2026-12-18.
- A page can create a Claude Doc, but a call that reads or edits one that exists is refused for good (`self_only`). It can read a Claude Sheet and not change one. Source: the type definitions of the `mcp` capability, runtime contract 0.2.111, checked 2026-12-18.
- A doc can show a live page inside it, from a link that stands alone and ends in `?live=1`. It works in Chrome. Safari, the iPhone and the iPad, and exports show the link. Source: tried in a throwaway doc, and the Claude Docs guide, checked 2026-12-18.
- A page can tell a Claude session something with `room.sendToClaudeSession` or `comments.sendToClaude`, after a click and only while a session can receive it. Source: the type definitions of both capabilities, not tried, checked 2026-12-18.
- A sync run with a short prompt still took 20 to 25 seconds, and a run that does nothing 11. Source: timed runs of a throwaway task, checked 2026-12-18.
- A document that didn't change comes as the same snapshot object in each delivery, so what a page worked out from it can be kept under that object. Source: the type definitions of the `db` capability, checked 2026-12-19.
- The database survives reloads, new versions of the page and sessions, and is erased with the artifact. It holds 25,000 documents and 100 MB, and 256 KiB in one document. Source: the type definitions of the `db` capability, checked 2026-12-18.
- The page has no transactions: each document is a write of its own, and the last writer wins. An agent's call with several writes makes all of them or none, and needs the version of each document that exists. Source: the same types, and the description of `db_write`, checked 2026-12-18.
- `update` merges objects by name at every depth and replaces a list as a whole. Names with dots and colons, such as `T-001.1` and `2030-03-29T10:30:00Z`, stay as they are. One update changed a priority, completed one step and added History rows, and left the other step alone. The names come back sorted, so their order says nothing. Source: `merge-test/T-001` in a throwaway page's database, checked 2026-12-18.
- `db_list` can save a collection as a file, with one JSON object for each document in a line. Source: the `todos` of the sample page, checked 2026-12-18.

- The page's own `update` merges the same way. It took 0.2 seconds, and the page's listener had the new value at once, marked with `hasPendingWrites`. Source: a throwaway page in Chrome, checked 2026-12-18.
- Four updates to one document that started together were all kept: two steps, the priority and the due date. Source: `merge-test/T-002` of the same page, checked 2026-12-18.
- A write that is refused rejects with `invalid_argument`, after 0.2 seconds from the server or at once for a document over 256 KiB. Nothing of it is kept. Source: the same page, checked 2026-12-18.
- The page's listener has its own write after 1 to 3 milliseconds. Four writes to one fact, at once or 40, 120 and 250 milliseconds apart, came back in order and never jumped to an older value. After a refused write, the listener had the old value again before the error arrived. Source: `merge-test/T-002` and `locked/x` of the throwaway page in Chrome, checked 2026-12-19.
- Nothing wakes a chat when a database changes. A chat can watch a page only for comments that are sent to Claude. Source: the description of the `watch` tool, checked 2026-12-19.
- A page can keep up to 4 KiB about its viewer with `room.presence`, without a click or a permission. The types say that claude.ai "may hand" it to the chat beside the page. It does: Peter changed a priority on the sample page and wrote a message without a word about it, and the message came with the note, with the right to-do, the old and the new value and the time. It comes as data from the page, and names the page. Source: the type definitions of the `room` capability, and Peter's message, checked 2026-12-19.
- A page can ask Claude itself with `sample`, from any device and with no chat open. claude.ai asks the person to allow it at the first call, and the types suggest that it remembers the answer for that page. An answer that needs thought takes 5 to 60 seconds and counts toward the person's usage. Source: the type definitions of the `sample` capability, not tried, checked 2026-12-19.
- A page can also send something to the chat beside it from a click, so that Claude starts at once. claude.ai then shows what will be sent and asks, each time. Without a chat beside the page it can't. Source: the type definitions of the `room` capability (`deliver: "send"`), not tried, checked 2026-12-19.
- A mod can wake Claude, but only in Claude Code: it can run on a timer, call a connector's tool and start a turn by itself, with no prompt, while a session is open on the person's computer. A claude.ai chat, a voice call and the phone app have no mods. Source: https://code.claude.com/docs/en/plugins/mods/overview.md and https://code.claude.com/docs/en/plugins/mods/api.md, not tried, checked 2026-12-19.
- Everybody who opens a shared page gets the same database. They have to be signed in to read it. Only the owner, editors and contributors can write, and somebody with only the link can't. Source: the guide of the `db` capability, checked 2026-12-19.
- What a write does while the connection is gone was not tried. The types say that a call can wait for up to two minutes. Source: the type definitions of the `db` capability, checked 2026-12-18.

## Follow-ups

- None. The page says so when a write takes longer than 10 seconds, so that a lost connection does not look like a saved change.

## Next action

None.
