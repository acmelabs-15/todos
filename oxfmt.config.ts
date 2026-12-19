// Format: Ultracite's Oxfmt preset with the same two deviations as brain, so the ACMElabs repos
// share one style: printWidth 100, and trailingComma "all".
import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  printWidth: 100,
  trailingComma: "all",
  ignorePatterns: [
    ...ultracite.ignorePatterns,
    // A built file (`bun run vendor`).
    "**/vendor",
    // Templates: the formatter would read {{name}} as code and change it.
    "**/*.html",
    // The skill's words, and real exports from Claude Docs.
    "**/*.md",
  ],
});
