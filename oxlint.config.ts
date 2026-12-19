// Lint: `bun lint` with Ultracite's Oxlint core preset, extended by hand, as in brain. It also runs
// the rules that need types. The check of the types is a step of its own in `bun run check`.
// Every relaxation below states its reason.
import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

/** `bun lint` has no rules on JSDoc comments, and it fails on a rule that it doesn't have. */
const isKnown = (name: string) => !name.startsWith("jsdoc");

const preset = defineConfig({
  ...core,
  plugins: core.plugins?.filter(isKnown),
  rules: Object.fromEntries(Object.entries(core.rules ?? {}).filter(([name]) => isKnown(name))),
});

export default defineConfig({
  extends: [preset],
  options: { typeAware: true },
  // The packages that the page uses stand in the skill as built files (`bun run vendor`).
  ignorePatterns: [...core.ignorePatterns, "**/vendor"],
  rules: {
    // As in brain: function declarations, with helpers above their callers.
    "func-style": "off",
    // As in brain: object keys are ordered by meaning, such as a to-do's facts in the order of the format.
    "sort-keys": "off",
    // As in brain: copies into the skill's vendor folder and into the catalog go in order, one after the other.
    "no-await-in-loop": "off",
    "typescript/consistent-type-definitions": ["error", "type"],
    // A `default` is for the kinds that need no case of their own.
    "typescript/switch-exhaustiveness-check": [
      "error",
      { considerDefaultExhaustiveForUnions: true },
    ],

    // An entry of the database can hold anything, so it is `unknown` until the code has looked at it.
    // It then says what it found with `as`, and shows a value of any kind as text.
    "typescript/no-unsafe-type-assertion": "off",
    "typescript/no-base-to-string": "off",
    // A blank value is an empty text, so `||` and a plain `if (text)` are meant.
    "typescript/prefer-nullish-coalescing": "off",
    "typescript/strict-boolean-expressions": "off",
    // A short arrow function may hand on what it calls, also where nobody uses the result.
    "typescript/no-confusing-void-expression": "off",
    "typescript/strict-void-return": "off",
    "typescript/promise-function-async": "off",
    // It asks for `!` in place of `as`, and `no-non-null-assertion` forbids that.
    "typescript/non-nullable-type-assertion-style": "off",
    // `part<HTMLButtonElement>(…)` says which element the caller gets.
    "typescript/no-unnecessary-type-parameters": "off",
  },
  overrides: [
    {
      // A test says what it expects in one line, and a value that isn't there fails it at once.
      files: ["**/__tests__/**"],
      rules: {
        // Some of them hand over a `javascript:` address, to see that it is refused.
        "no-script-url": "off",
        "require-await": "off",
        "typescript/no-non-null-assertion": "off",
        // They read examples and answers as JSON, which is `any`.
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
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
