/**
 * Runs Claude Code's own check of the plugin: bun run validate. The repository has no
 * marketplace of its own (DEC-068).
 *
 * The skill needs a claude.ai account and its artifacts, so it is a plugin for Claude only, and no other host's check runs here.
 */
import { $ } from "bun";

if (!Bun.which("claude")) {
  console.error(
    "claude is not on the PATH. Install Claude Code first: bun add -g @anthropic-ai/claude-code",
  );
  process.exit(1);
}
const { exitCode } = await $`claude plugin validate plugin --strict`.nothrow();
process.exitCode = exitCode;
