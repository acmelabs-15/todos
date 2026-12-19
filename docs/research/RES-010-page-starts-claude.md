---
id: RES-010
status: in-progress
outcome: partial
kind: research
from: IDEA-002#01
date: 2026-12-19
---
# RES-010: How something done on the page can make Claude speak up

## Question

Peter opens a to-do again on the page. How can Claude bring up what to check in the conversation at once, in a chat and in a live voice call, with nothing to approve?

## Answer

Not settled. Nothing that claude.ai offers a page does it. What can do it is Claude watching the list, once Peter asks for it. Waiting in the same turn works in a call. Watching in the background would leave Claude free to talk, and has to be tried.

## Findings

- `room.sendToClaudeSession` with `deliver: "send"` starts Claude in the chat beside the page. claude.ai showed its dialog each time. Four sends reached the chat, also during a voice call. Source: a throwaway page, tried with Peter, checked 2026-12-19.
- The call read none of the first three answers aloud. They stood in the chat as text. Source: Peter's words in the call, checked 2026-12-19.
- A question with choices is not read out either when the page started the turn. Peter saw it on the screen and heard nothing. Source: Peter's words in the call, checked 2026-12-19.
- The types say that a page can't start Claude's turn by itself: the person's own message or their answer to the dialog does. Source: the type definitions of the `room` capability, runtime contract 0.2.111, checked 2026-12-19.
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
- In a voice call, Claude tells the results of work that was asked for in the call. Source: https://support.claude.com/en/articles/11101966-use-voice-mode, checked 2026-12-19.

## Follow-ups

- Does a call speak when something other than a message wakes the chat? A reminder that Peter asks for in the call shows that without building anything. Without it, no hook or task helps in a call.
- What does watching for half an hour cost?
- Peter wants to set it up once instead of asking each time. An instruction in the skill can do that. Does a call still speak an answer when Claude goes on watching after it in the same turn?

## Next action

Let a small helper watch the sample list in the background and end when something was opened again. See how long it lasts after Claude's answer, whether the call speaks then, and what it costs.
