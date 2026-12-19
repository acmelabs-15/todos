import { describe, expect, test } from "bun:test";

import { AGENT_NOTICE } from "../agent-notice";
import { buildDoc } from "../build-doc";
import type { List } from "../list";
import { picnicList } from "./fixtures/lists";

const linked = (): List => ({
  ...picnicList(),
  pageUrl: "https://claude.ai/artifact/page",
  syncTaskId: "trig_123",
});
const markdownOf = async (list = linked()) => (await buildDoc(list)).doc.markdown;
const section = (markdown: string, heading: string) =>
  markdown.split(`\n## ${heading}\n`)[1]!.split("\n## ")[0]!.trim();

describe("the doc", () => {
  test("has the list's name and only its to-dos and History", async () => {
    const { name, doc } = await buildDoc(linked());
    expect(name).toBe("Summer plans");
    expect(doc.markdown.split("\n").filter((line) => /^##? /u.test(line))).toEqual([
      "# Summer plans",
      "## To-dos",
      "## History",
    ]);
  });

  test("tells an agent to load the skill before anything else", async () => {
    const first = (await markdownOf()).split("\n").find((line) => line.startsWith("**"))!;
    expect(first).toBe(`**${AGENT_NOTICE}**`);
    expect(first).toContain("https://github.com/acmelabs-15/todos");
  });

  test("holds words to replace while the page and the sync task do not exist yet", async () => {
    const markdown = await markdownOf(picnicList());
    expect(markdown.match(/PAGE_LINK/gu)).toHaveLength(1);
    expect(markdown.match(/SYNC_TASK_ID/gu)).toHaveLength(1);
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
    const rows = section(await markdownOf(), "History")
      .split("\n")
      .filter((line) => line.startsWith("|"));
    expect(rows).toEqual([
      "| Date | ID | Change |",
      "| --- | --- | --- |",
      "| 2030-05-02 | T-001.1 | Checked |",
      "| 2030-05-01 | T-001, T-002, T-003 | Created |",
    ]);
  });

  test("names the list's own categories and tags at its top", async () => {
    const top = (await markdownOf()).split("\n## ")[0]!;
    expect(top).toContain("\n- **Categories**: Home, Garden\n- **Tags**: #quick #this-week\n");
  });
});
