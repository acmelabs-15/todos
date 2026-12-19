# Capabilities

What work in this repo needs beyond brain itself: toolchain checks, library skills and MCP servers. The capability check in brain's protocol reads this file. setup-brain wrote it from the repo's files after the user's yes; keep it current by hand as the repo changes.

## Toolchain

A check passes when the command prints a version inside its range, a semver range.

| Command | Version | From |
|---|---|---|
| `bun --version` | `~1.4.0` | `engines` in `package.json` |

## Library skills

Load a library's skills before you write code that uses the library. `plugin:*` means every skill of that plugin.

| Library | Skills |
|---|---|
| `@acmelabs/design-system` | `html-artifacts`, `choose-and-compose`, `data-layouts`, `forms-and-accessibility`: each a `SKILL.md` under `node_modules/@acmelabs/design-system/skills/` |

## Servers

`Prove with` names the read-only call that shows the server answers. Put the server's own tool there when you know it.

| Server | Configured in | Prove with |
|---|---|---|
| `acme-design-system` | `bun run design-system`, once for each clone. It is not in `.mcp.json`, because people who install the plugin would get it too (DEC-030) | `resolve_version` with `packageVersion: 0.3.3`, `framework: html` |
