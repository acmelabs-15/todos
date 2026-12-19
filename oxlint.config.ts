// Lint: Ultracite's Oxlint core preset, extended by hand, as in brain. The TypeScript compiler
// check stays a separate step, `bun run typecheck`. Every relaxation below states its reason.
import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  extends: [core],
  // TanStack Virtual stands in the skill as a built file (`bun run vendor`).
  ignorePatterns: [...core.ignorePatterns, "**/vendor"],
  rules: {
    // As in brain: function declarations, with helpers above their callers.
    "func-style": "off",
    // As in brain: object keys are ordered by meaning, such as a to-do's facts in the order of the doc.
    "sort-keys": "off",
    // As in brain: writes to the doc's copy and to the catalog go in order, one after the other.
    "no-await-in-loop": "off",
    "typescript/consistent-type-definitions": ["error", "type"],
  },
  overrides: [
    {
      // A test says what it expects in one line, and a value that isn't there fails it at once.
      files: ["**/__tests__/**"],
      // Some of them hand over a `javascript:` address, to see that it is refused.
      rules: {
        "no-script-url": "off",
        "require-await": "off",
        "typescript/no-non-null-assertion": "off",
        "unicorn/consistent-function-scoping": "off",
        "unicorn/no-await-expression-member": "off",
      },
    },
    {
      // Its parts call each other: an action draws, and what is drawn acts. No order of them suits the rule.
      files: ["plugin/skills/todos/assets/page/page.ts"],
      rules: { "no-use-before-define": "off" },
    },
  ],
});
