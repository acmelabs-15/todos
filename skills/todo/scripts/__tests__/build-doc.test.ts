import { describe, expect, test } from "bun:test";
import { buildDoc } from "../build-doc";
import type { List } from "../list";
import { picnicList } from "./fixtures/lists";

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
        "",
        "> Somewhere with shade.",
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

  test("keeps details from starting a block of the doc", async () => {
    const list = linked();
    list.todos[0]!.details = "<?claude block me?>";
    expect(await markdownOf(list)).toContain("\n> \\<?claude block me?>\n");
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

  test("says in which order the statuses count", async () => {
    expect(await markdownOf()).toContain("Status is the first of these that fits:");
  });
});
