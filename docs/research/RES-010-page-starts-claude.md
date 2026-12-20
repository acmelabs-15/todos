---
id: RES-010
status: resolved
outcome: answered
kind: research
from: user
date: 2026-12-19
---
# RES-010: How something done on the page can make Claude speak up

## Question

Peter opens a to-do again on the page. How can Claude bring up what to check in the conversation at once, in a chat and in a live voice call, with nothing to approve?

## Answer

There is no feature that does it by itself. Peter read the routes on 2026-12-19 and wants none of them: the note that comes with his next message is enough (DEC-036). These were the closest, and none was tried as a whole:

- In a text chat: a connector of Peter's own with a task that ends when something changed, or the page moving the time of a reminder that belongs to the chat. The first needs a small server, the second one approval.
- In a voice call: Claude watches the list after Peter asked for it aloud. He heard that work for 30 seconds.
- In Claude Code on a computer: a mod that looks at the database, or a hook that watches a file.

## Findings

- `room.sendToClaudeSession` with `deliver: "send"` makes Claude answer in the open chat beside the page. claude.ai showed its dialog each time. Four sends reached the chat, also during a voice call. Source: a throwaway page, tried with Peter, checked 2026-12-19.
- The call read none of the first three answers aloud. They stood in the chat as text. Source: Peter's words in the call, checked 2026-12-19.
- A question with choices is not read out either when the page started the turn. Peter saw it on the screen and heard nothing. Source: Peter's words in the call, checked 2026-12-19.
- The types say that a page alone can't make Claude answer in the open chat: the person's own message or their answer to the dialog does. Source: the type definitions of the `room` capability, runtime contract 0.2.111, checked 2026-12-19.
- A comment to Claude can wake the session that made the page in Claude Code. This chat can't be woken that way: `watch` answers `no_address`. Source: https://code.claude.com/docs/en/artifacts.md and the `watch` tool, checked 2026-12-19.
- A page can start a scheduled task after the person allows the connector once. Whether a task that belongs to a chat wakes that chat then was not tried. Source: RES-001, checked 2026-12-19.
- A server can push events into Claude Code, and a mod can start a turn there. Both work only in Claude Code, and events only in a terminal session. Source: https://code.claude.com/docs/en/mcp.md and https://code.claude.com/docs/en/plugins/mods/api.md, checked 2026-12-19.
- A hook can run in the background and wake an idle session at once, with nothing to approve (`asyncRewake`, exit code 2). Only a hook that runs a shell command can do that. Source: https://code.claude.com/docs/en/hooks.md, not tried, checked 2026-12-19.
- A claude.ai chat runs Claude Code 2.1.353 and the hooks of installed plugins. Its shell can't reach claude.ai (403), so a script there can't read the list. Source: `claude --version`, the session start hook of brain, and a request from the shell, checked 2026-12-19.
- What runs in the background of a claude.ai chat is usually stopped a few minutes after the last answer, so a hook can't wait there for long. Source: the instructions of the chat's workspace, checked 2026-12-19.
- A channel is a server that pushes messages into a running Claude Code session, which has to be started with `--channels`. While it is a preview, only servers on Anthropic's list are taken, or one's own with a flag for development. It doesn't help a claude.ai chat, and the page would still have to reach that server. Source: https://code.claude.com/docs/en/channels.md, checked 2026-12-19.
- Claude can watch the list for a person in a call, and the call speaks the answer. Peter asked aloud to wait 30 seconds and then look. He opened two to-dos again meanwhile, and heard both named, with what depends on them and nothing to approve. Source: the sample page's History and Peter's words in the call, checked 2026-12-19.
- The call has a timer of its own and speaks when it ends. Source: a timer of 30 seconds in Peter's call, checked 2026-12-19.
- Work in the background that Peter asked for aloud woke the chat when it ended, 30 seconds after Claude's answer, and the call spoke up by itself. A scheduled reminder for the chat came as text only, but the call was speaking at that moment. Source: Peter's words in the call, checked 2026-12-19.
- A connector can give Claude a long task that ends when something changes. In new claude.ai chats on Pro, Max and Ultra, Claude "usually picks up the result unprompted", also in a chat that had stopped, and follows a task for up to seven days. The connector has to speak the protocol revision 2026-07-28. Source: https://code.claude.com/docs/en/mcp.md, not tried, checked 2026-12-19.
- A voice call is reported to connect with an older protocol and can't start such a task. Chats in the phone app are reported without tasks too. Source: https://github.com/anthropics/claude-ai-mcp/issues/1356 and https://github.com/anthropics/claude-ai-mcp/issues/1411, checked 2026-12-19.
- A page of a connector (an MCP App) can send Claude a message after a click, and claude.ai offers "Always allow" for that. An artifact page has no such choice. Source: https://claude.com/docs/connectors/interactive.md, not tried, checked 2026-12-19.
- Starting a scheduled task that belongs to a chat is reported to open a new, empty chat. Its own time does reach the chat it belongs to. So a page that may use `update_trigger` could move the time of such a reminder to a minute ahead. Source: https://github.com/anthropics/claude-code/issues/94748 and https://github.com/anthropics/claude-code/issues/113035, and the reminder in Peter's call; the last step is not tried, checked 2026-12-19.
- The dialog for `sendToClaudeSession` can't be remembered or turned off. Source: the type definitions of the `room` capability, and no setting in the docs, checked 2026-12-19.
- In Claude Code on a computer, a mod can read a connector on a timer and start a turn, with no approval and no model calls while it waits. Whether the artifact database can be reached there is open. Source: https://code.claude.com/docs/en/plugins/mods/api.md, not tried, checked 2026-12-19.
- A hook there can watch a file and wake Claude, and a page that is installed as an app can write that file. Source: https://code.claude.com/docs/en/hooks.md, https://github.com/anthropics/claude-code/issues/95440 and the types of the `desktop` capability, not tried as a whole, checked 2026-12-19.
- Mods don't run in a claude.ai chat, and its workspace pauses a few minutes after the last answer. Source: the `plugin-authoring` skill and https://code.claude.com/docs/en/claude-code-on-the-web.md, checked 2026-12-19.
- `db_usage` answers with about 100 bytes and the size of the whole database, so it can show that something changed, but not who changed it. Source: eight reads of the sample page, checked 2026-12-19.
- A page can speak aloud with the `tts` capability once the person has clicked in it, and is refused while claude.ai uses the microphone. Source: the types of the `tts` capability, not tried, checked 2026-12-19.
- In a voice call, Claude tells the results of work that was asked for in the call. Source: https://support.claude.com/en/articles/11101966-use-voice-mode, checked 2026-12-19.

## Follow-ups

- Does a call speak a wake-up that is not work Peter asked for aloud? A reminder of the chat, with nobody talking, shows it.
- How long does a small helper live after Claude's answer, in a chat and in a call?
- What does watching for half an hour cost?
- Peter wants to set it up once instead of asking each time. An instruction in the skill can do that. Does a call still speak an answer when Claude goes on watching after it in the same turn?

## Next action

None.
