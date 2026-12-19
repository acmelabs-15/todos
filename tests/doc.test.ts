import { describe, expect, test } from "bun:test";
import sample from "../evals/fixtures/todo/spring-projects.json";
import { buildDoc } from "../skills/todo/scripts/build-doc";
import type { List } from "../skills/todo/scripts/list";
import { readDoc } from "../skills/todo/scripts/read-doc";
import { picnicList } from "./lists";

const linked = (): List => ({ ...picnicList(), pageUrl: "https://claude.ai/artifact/page", syncTaskId: "trig_123" });
const markdownOf = async (list = linked()) => (await buildDoc(list)).doc.markdown;
const section = (markdown: string, heading: string) => markdown.split(`\n## ${heading}\n`)[1]!.split("\n## ")[0]!.trim();

describe("the doc", () => {
  test("has the list's name and four sections in order", async () => {
    const { name, doc } = await buildDoc(linked());
    expect(name).toBe("Summer plans");
    expect(doc.markdown.split("\n").filter((line) => /^##? /.test(line))).toEqual([
      "# Summer plans",
      "## Format",
      "## Rules",
      "## To-dos",
      "## History",
    ]);
  });

  test("tells an agent to load the skill before anything else", async () => {
    const first = (await markdownOf()).split("\n").find((line) => line.startsWith("**"))!;
    expect(first).toStartWith("**Agents: load the `todo` skill before you change anything here.**");
    expect(first).toContain("https://github.com/acmelabs-15/todo");
  });

  test("holds words to replace while the page and the sync task do not exist yet", async () => {
    const markdown = await markdownOf(picnicList());
    expect(markdown.match(/PAGE_LINK/g)).toHaveLength(1);
    expect(markdown.match(/SYNC_TASK_ID/g)).toHaveLength(1);
  });

  test("keeps each to-do in one place, and leaves blank facts out", async () => {
    expect(section(await markdownOf(), "To-dos")).toBe(
      [
        "### T-001: Plan the picnic",
        "",
        "- **Category**: Home",
        "- **Priority**: P1",
        "- **Due**: 2030-06-01",
        "- **Tags**: #quick #this-week",
        "- **Links**: [Park map](https://example.com/map)",
        "- **Notes**: Somewhere with shade.",
        "",
        "- [x] T-001.1 Pick a park",
        "- [ ] T-001.2 Invite two friends",
        "- [ ] T-001.3 Pack the basket (blocked by T-001.2, T-002)",
        "",
        "### T-002: Buy a blanket",
        "",
        "- **Category**: Home",
        "- **Priority**: P2",
        "",
        "- [ ] T-002.1 Order one online",
        "",
        "### T-003: Water the tomatoes",
        "",
        "- **Category**: Garden",
        "- **Priority**: P0",
        "- **Blocked by**: T-002",
        "",
        "- [ ] T-003.1 Fill the can",
      ].join("\n"),
    );
  });

  test("keeps History as a table, newest first", async () => {
    const rows = section(await markdownOf(), "History").split("\n").filter((line) => line.startsWith("|"));
    expect(rows).toEqual([
      "| Date | ID | Change |",
      "| --- | --- | --- |",
      "| 2030-05-02 | T-001.1 | Checked |",
      "| 2030-05-01 | T-001, T-002, T-003 | Created |",
    ]);
  });

  test("has nothing of the template left to fill", async () => {
    expect(await markdownOf()).not.toMatch(/\{\{\w+\}\}/);
  });
});

describe("reading the doc back", () => {
  test("gives the list that a real exported doc was built from", async () => {
    // exported-doc.md came out of Claude Docs. Only the name in it was changed.
    const exported = await Bun.file(`${import.meta.dir}/fixtures/exported-doc.md`).text();
    expect(readDoc(exported)).toEqual(sample as List);
  });

  test("gives every part of a list back", async () => {
    const list = linked();
    list.todos[0]!.waitingOn = "The park permit";
    expect(readDoc(await markdownOf(list))).toEqual(list);
  });

  test("gives a person's own words back, whatever characters they hold", async () => {
    const odd = "Choose *red* | blue <b> \\ [x](y) snake_case {{title}} $& `code`";
    const list = linked();
    Object.assign(list.todos[1]!, { title: odd, notes: odd, waitingOn: odd });
    list.todos[1]!.steps[0]!.text = `${odd} (and a dog)`;
    list.history[0]!.change = odd;
    expect(readDoc(await markdownOf(list))).toEqual(list);
  });

  test("keeps a web address with brackets whole", async () => {
    const list = linked();
    list.todos[1]!.links = [{ text: "Wool", url: "https://example.com/wool_(fibre)" }];
    expect(readDoc(await markdownOf(list)).todos[1]!.links[0]!.url).toBe("https://example.com/wool_%28fibre%29");
  });

  test("reads a list that has no tags", async () => {
    expect(readDoc(await markdownOf({ ...linked(), tags: [], todos: [], history: [] })).tags).toEqual([]);
  });

  test("keeps a value that is wrong, so that the checker can name it", async () => {
    const markdown = (await markdownOf()).replace("**Priority**: P0\n", "**Priority**: High\n");
    expect(readDoc(markdown).todos[2]!.priority as string).toBe("High");
  });

  test.each(["To-dos", "History"])("says so when the %s section is gone", async (heading) => {
    const markdown = (await markdownOf()).replace(`## ${heading}`, "## Other");
    expect(() => readDoc(markdown)).toThrow(`the doc has no ${heading} section`);
  });
});
