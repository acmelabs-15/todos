/**
 * Runs Claude Code's own check of the plugin and of its marketplace file: bun run validate
 *
 * The skill needs a claude.ai account and its artifacts, so it is a plugin for Claude only, and no other host's check runs here.
 */
import { $ } from "bun";

if (!Bun.which("claude")) {
  console.error("claude is not on the PATH. Install Claude Code first: bun add -g @anthropic-ai/claude-code");
  process.exit(1);
}
for (const manifest of [".", ".claude-plugin/plugin.json"]) {
  const { exitCode } = await $`claude plugin validate ${manifest} --strict`.nothrow();
  if (exitCode) process.exitCode = 1;
}
