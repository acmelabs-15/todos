import { describe, expect, test } from "bun:test";

import sample from "../../../../../evals/fixtures/todos/spring-projects.json";
import { buildDoc } from "../build-doc";
import { fillList } from "../fill-list";
import type { List } from "../list";
import { readDoc } from "../read-doc";
import { picnicList } from "./fixtures/lists";

const linked = (): List => ({
  ...picnicList(),
  pageUrl: "https://claude.ai/artifact/page",
  syncTaskId: "trig_123",
});
const markdownOf = async (list = linked()) => (await buildDoc(list)).doc.markdown;

describe("reading the doc back", () => {
  test("gives the list that a real exported doc was built from", async () => {
    // exported-doc.md came out of Claude Docs. Only the name in it was changed.
    const exported = await Bun.file(`${import.meta.dir}/fixtures/exported-doc.md`).text();
    expect(readDoc(exported)).toEqual(fillList(sample).list);
  });

  test("gives every part of a list back", async () => {
    const list = linked();
    list.todos[0]!.externalBlockers = [
      { text: "The park permit", url: "https://example.com/permit" },
      { text: "Good weather", url: "" },
    ];
    expect(readDoc(await markdownOf(list))).toEqual(list);
  });

  test("gives a person's own words back, whatever characters they hold", async () => {
    const odd = "Choose *red* | blue <b> \\ [x](y) snake_case {{title}} $& `code`";
    const list = linked();
    Object.assign(list.todos[1]!, {
      title: odd,
      details: odd,
      externalBlockers: [
        { text: odd, url: "" },
        { text: odd, url: "https://example.com/a" },
      ],
    });
    list.todos[1]!.steps[0]!.text = `${odd} (and a dog)`;
    list.history[0]!.change = odd;
    expect(readDoc(await markdownOf(list))).toEqual(list);
  });

  test("gives details back with their paragraphs, lists and links", async () => {
    const details =
      "The **sunny** side.\n\nBuy:\n\n- 8 boards from [the shop](https://example.com/x)\n- Screws\n\n- [ ] T-001.9 Not a step\n### T-009: Not a to-do\n## History";
    const list = linked();
    list.todos[0]!.details = details;
    expect(readDoc(await markdownOf(list))).toEqual(list);
  });

  test("gives back that somebody started, and what Claude suggests", async () => {
    const list = linked();
    Object.assign(list.todos[1]!, { started: true, suggestion: "Check whether *two* still fit." });
    expect(readDoc(await markdownOf(list))).toEqual(list);
    expect(() =>
      readDoc(
        "# x\n\n- **Categories**: A\n- **Tags**: none yet\n\n## To-dos\n\n### T-001: A\n\n- **Started**: soon\n\n## History\n",
      ),
    ).toThrow("T-001 has Started with something else than yes: soon");
  });

  test("gives a to-do without steps back, done or not", async () => {
    const list = linked();
    for (const done of [true, false]) {
      Object.assign(list.todos[1]!, { steps: [], done });
      expect(await markdownOf(list)).toContain(`- [${done ? "x" : " "}] T-002 Done\n`);
      expect(readDoc(await markdownOf(list))).toEqual(list);
    }
  });

  test.each([
    ["neither steps nor a checkbox", ""],
    ["both", "- [ ] T-002.1 Order one online\n- [x] T-002 Done"],
    ["other words in its own checkbox", "- [ ] T-002 Order one online"],
  ])("says so when a to-do has %s", async (_, lines) => {
    const markdown = (await markdownOf()).replace("- [ ] T-002.1 Order one online", lines);
    expect(() => readDoc(markdown)).toThrow(
      'T-002 needs steps, or else the one line "- [ ] T-002 Done"',
    );
  });

  test("keeps a web address with brackets whole", async () => {
    const list = linked();
    list.todos[1]!.links = [{ text: "Wool", url: "https://example.com/wool_(fibre)" }];
    expect(readDoc(await markdownOf(list)).todos[1]!.links[0]!.url).toBe(
      "https://example.com/wool_%28fibre%29",
    );
  });

  test("reads a list that has no tags", async () => {
    expect(
      readDoc(await markdownOf({ ...linked(), tags: [], todos: [], history: [] })).tags,
    ).toEqual([]);
  });

  test("keeps a value that is wrong, so that the checker can name it", async () => {
    const markdown = (await markdownOf()).replace("**Priority**: P0\n", "**Priority**: High\n");
    expect(readDoc(markdown).todos[2]!.priority as string).toBe("High");
  });

  test.each(["To-dos", "History"])("says so when the %s section is gone", async (heading) => {
    const markdown = (await markdownOf()).replace(`## ${heading}`, "## Other");
    expect(() => readDoc(markdown)).toThrow(`the doc has no ${heading} section`);
  });

  test.each([
    ["- **Priority**: P0", "- **Priority:** P0"],
    ["- **Priority**: P0", "- **priority**: P0"],
    ["- **Blocked by**: T-002", "- **Blocked by**:T-002"],
    ["- [ ] T-003.1 Fill the can", "- [] T-003.1 Fill the can"],
    ["- [ ] T-003.1 Fill the can", "- [ ] Fill"],
    ["- [ ] T-003.1 Fill the can", "Fill the can tomorrow"],
  ])("names a line it cannot read: %p written as %p", async (right, wrong) => {
    const markdown = (await markdownOf()).replace(`${right}\n`, `${wrong}\n`);
    expect(() => readDoc(markdown)).toThrow(
      `T-003 has a line that is not a fact, a detail or a step: ${wrong}`,
    );
  });

  test("names a fact that stands twice", async () => {
    const markdown = (await markdownOf()).replace(
      "- **Priority**: P0\n",
      "- **Priority**: P0\n- **Priority**: P1\n",
    );
    expect(() => readDoc(markdown)).toThrow("T-003 has Priority twice");
  });

  test.each([
    [
      "[Map](https://example.com/map)",
      "https://example.com/map",
      "T-001 has Links with something that is not a markdown link: https://example.com/map",
    ],
    [
      "[Map](https://example.com/map)",
      "[Map](https://example.com/map) and the plan",
      "T-001 has Links with something that is not a markdown link: and the plan",
    ],
  ])(
    "names words under Links that are not a link: %p written as %p",
    async (right, wrong, message) => {
      const list = linked();
      list.todos[0]!.links = [{ text: "Map", url: "https://example.com/map" }];
      const markdown = (await markdownOf(list)).replace(right, wrong);
      expect(() => readDoc(markdown)).toThrow(message);
    },
  );

  test("names words beside the link of an external blocker", async () => {
    const list = linked();
    list.todos[0]!.externalBlockers = [{ text: "The permit", url: "https://example.com/permit" }];
    const markdown = (await markdownOf(list)).replace("[The permit]", "Maybe [The permit]");
    expect(() => readDoc(markdown)).toThrow(
      "T-001 has an External blocker with something beside its link: Maybe [The permit](https://example.com/permit)",
    );
  });

  test("names a line that stands before the first to-do", async () => {
    const markdown = (await markdownOf()).replace("## To-dos\n", "## To-dos\n\nCall the plumber\n");
    expect(() => readDoc(markdown)).toThrow(
      "To-dos has a line before its first to-do: Call the plumber",
    );
  });

  test("finds the History table also without the sentence above it", async () => {
    const markdown = await markdownOf();
    const without = markdown.replace(/One row for each change.*\n/u, "");
    expect(without).not.toBe(markdown);
    expect(readDoc(without).history).toEqual(linked().history);
  });

  test("says so when the History table is gone", async () => {
    const markdown = (await markdownOf()).replace("| Date | ID | Change |", "");
    expect(() => readDoc(markdown)).toThrow("History has no table with Date, ID and Change");
  });

  test("names a line in History that is not a row", async () => {
    const markdown = (await markdownOf()).replace(
      "| 2030-05-02 | T-001.1 | Checked |",
      "2030-05-02: checked T-001.1",
    );
    expect(() => readDoc(markdown)).toThrow(
      "History has a line that is not a row: 2030-05-02: checked T-001.1",
    );
  });

  test.each([
    ["## History", "## Notes\n\nCall the school.\n\n## History", "a section too many: Notes"],
    [
      "## History",
      "## History\n\nCall the school.",
      "History has a line before its table: Call the school.",
    ],
  ])("names what somebody added to the doc outside its parts (%#)", async (before, after, says) => {
    const markdown = (await markdownOf()).replace(before, after);
    expect(() => readDoc(markdown)).toThrow(says);
  });

  test.each(["Categories", "Tags"])("says so when the top has no %s line", async (name) => {
    const markdown = (await markdownOf()).replace(`- **${name}**: `, `${name}: `);
    expect(() => readDoc(markdown)).toThrow(`the top of the doc has no ${name} line`);
  });
});
