import { describe, expect, test } from "bun:test";

/**
 * What the 26 skills of addyosmani/agent-skills have in common and its own checks
 * don't look at (RES-013). Counted at the commit that `check:skill` uses.
 */
const SKILL = new URL("../../plugin/skills/todos/", import.meta.url).pathname;
const read = async (path: string) =>
  (await Bun.file(`${SKILL}${path}`).text()).replaceAll(/^```.*?^```/gmsu, "");

const SMALL = new Set(["a", "an", "and", "from", "in", "of", "or", "the", "to"]);
const isTitle = (heading: string) =>
  heading.split(/[\s-]+/u).every((word) => SMALL.has(word) || /^[A-Z]/u.test(word));

describe.each(["SKILL.md", "references/list-format.md", "references/other-trackers.md"])(
  "%s",
  (path) => {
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
  },
);

test.each(["Red Flags", "Verification"])("%s is a list of phrases", async (name) => {
  const [, section = ""] = (await read("SKILL.md")).split(`\n## ${name}\n`);
  const items = section.split("\n## ")[0]!.match(/^- .+$/gmu) ?? [];
  expect(items.length).toBeGreaterThan(3);
  expect(items.filter((item) => item.endsWith("."))).toEqual([]);
});

test("the description is as short as theirs, and leaves what the skill is not for to the body", async () => {
  const { description = "" } =
    /^description: (?<description>.+)$/mu.exec(await read("SKILL.md"))?.groups ?? {};
  expect(description).toMatch(/^[A-Z][a-z]+s .+\. Use when /u);
  expect(description.length).toBeLessThanOrEqual(616);
  expect(description).not.toMatch(/\bnot (?:for|when)\b|\bdon't use\b/iu);
});

test.each([
  ["Common Rationalizations", /^\| ".+" \| .+ \|$/gmu, 4, 11],
  ["Red Flags", /^- .+$/gmu, 6, 15],
  ["Verification", /^- \[ \] .+$/gmu, 5, 13],
])("%s is as long as theirs", async (name, item, least, most) => {
  const [, section = ""] = (await read("SKILL.md")).split(`\n## ${name}\n`);
  const { length } = section.split("\n## ")[0]!.match(item) ?? [];
  expect(length).toBeGreaterThanOrEqual(least);
  expect(length).toBeLessThanOrEqual(most);
});

test("each eval has 3 to 7 expectations", async () => {
  const { evals } = (await Bun.file(
    new URL("../../evals/cases/todos.json", import.meta.url),
  ).json()) as { evals: { id: number; expectations: string[] }[] };
  expect(
    evals.filter(({ expectations: { length } }) => length < 3 || length > 7).map(({ id }) => id),
  ).toEqual([]);
});
