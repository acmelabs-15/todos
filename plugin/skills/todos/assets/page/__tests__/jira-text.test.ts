import { expect, test } from "bun:test";

import { jiraLinks, jiraText } from "../jira-text";

const CASES: [says: string, markdown: string, jira: string][] = [
  ["bold words and slanted ones", "**Tomatoes** at the *back*", "*Tomatoes* at the _back_"],
  ["a link", "The [plan](https://example.com/a_b)", "The [plan|https://example.com/a_b]"],
  ["code in a line", "Run `bun test`", "Run {{bun test}}"],
  ["a list in a list", "- one\n  - two\n- three", "* one\n** two\n* three"],
  ["numbers", "1. Dig\n2. Plant", "# Dig\n# Plant"],
  ["a heading and a paragraph", "## Soil\n\nDark.", "h2. Soil\n\nDark."],
  ["a table", "| a | b |\n|---|---|\n| 1 | 2 |", "||a||b||\n|1|2|"],
  ["code of its own", "```js\nlet a;\n```", "{code}\nlet a;\n{code}"],
  ["a quote", "> Later", "{quote}\nLater\n{quote}"],
];
test.each(CASES)("%s stands in Jira's markup", (_, markdown, jira) =>
  expect(jiraText(markdown)).toBe(jira),
);

test("what only looks like Jira's markup stays as it is", () => {
  expect(jiraText("Use {soil} at -5 degrees, \\[maybe]")).toBe(
    String.raw`Use \{soil} at \-5 degrees, \[maybe]`,
  );
  expect(jiraText("snake_case and a-b - c")).toBe("snake_case and a-b - c");
});

test("links stand under a heading, and none make no heading", () => {
  expect(jiraLinks("Links", [{ text: "Park [map]", url: "https://example.com/map" }])).toBe(
    String.raw`*Links*

* [Park \[map]|https://example.com/map]`,
  );
  expect(jiraLinks("Links", [])).toBe("");
});
