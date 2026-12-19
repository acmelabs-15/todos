import { describe, expect, test } from "bun:test";

/**
 * What all 26 skills of addyosmani/agent-skills have in common and its own checks
 * don't look at. Counted at the commit that `check:skill` uses.
 */
const SKILL = new URL("../../plugin/skills/todos/", import.meta.url).pathname;
const read = async (path: string) =>
  (await Bun.file(`${SKILL}${path}`).text()).replaceAll(/^```.*?^```/gmsu, "");

const SMALL = new Set(["a", "an", "and", "from", "in", "of", "or", "the", "to"]);
const isTitle = (heading: string) =>
  heading.split(/[\s-]+/u).every((word) => SMALL.has(word) || /^[A-Z]/u.test(word));

describe.each(["SKILL.md", "references/list-format.md"])("%s", (path) => {
  test("has its sections in title case", async () => {
    const headings = (await read(path)).matchAll(/^## (?<name>.+)$/gmu);
    expect(
      [...headings].map(({ groups }) => groups!.name!).filter((name) => !isTitle(name)),
    ).toEqual([]);
  });
  test("has the colon of a bold label inside the bold", async () => {
    expect((await read(path)).match(/^\s*(?:-|\d+\.) \*\*[^*]+\*\*:.*$/gmu)).toBeNull();
  });
  test("rules its tables with |---|", async () => {
    expect((await read(path)).match(/^\|.*\s-{3,}.*\|$/gmu)).toBeNull();
  });
});

test.each(["Red Flags", "Verification"])("%s is a list of phrases", async (name) => {
  const [, section = ""] = (await read("SKILL.md")).split(`\n## ${name}\n`);
  const items = section.split("\n## ")[0]!.match(/^- .+$/gmu) ?? [];
  expect(items.length).toBeGreaterThan(3);
  expect(items.filter((item) => item.endsWith("."))).toEqual([]);
});
