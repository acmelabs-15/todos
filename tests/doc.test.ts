import { describe, expect, test } from "bun:test";
import { buildDoc } from "../skills/todo/scripts/build-doc";
import { picnicList } from "./lists";

const linked = () => ({
  ...picnicList(),
  pageUrl: "https://claude.ai/artifact/page",
  syncTaskId: "trig_123",
});
const markdownOf = async (list = linked()) => (await buildDoc(list)).doc.markdown;
const headings = (markdown: string) => markdown.split("\n").filter((line) => /^##? /.test(line));
const tableUnder = (markdown: string, heading: string) =>
  markdown
    .split(`\n## ${heading}\n`)[1]!
    .split("\n## ")[0]!
    .split("\n")
    .filter((line) => line.startsWith("|"));

test("the doc has the list's name and the five sections in order", async () => {
  const { name, doc } = await buildDoc(linked());
  expect(name).toBe("Summer plans");
  expect(headings(doc.markdown)).toEqual([
    "# Summer plans",
    "## Format rules",
    "## Rules for Claude (strict)",
    "## To-dos",
    "## Details",
    "## History",
  ]);
});

describe("the top of the doc", () => {
  test("tells an agent to load the skill before anything else", async () => {
    const [first] = (await markdownOf()).split("\n").filter((line) => line.startsWith("**"));
    expect(first).toStartWith("**Agents: load the `todo` skill before you change anything in this doc.**");
    expect(first).toContain("https://github.com/acmelabs-15/todo");
  });

  test("links the page and names the sync task and the time zone", async () => {
    const markdown = await markdownOf();
    expect(markdown).toContain("[Summer plans page](https://claude.ai/artifact/page)");
    expect(markdown).toContain("trig_123");
    expect(markdown).toContain("America/New_York");
  });

  test("holds a word to replace while the page and the sync task do not exist yet", async () => {
    const markdown = await markdownOf(picnicList());
    expect(markdown.match(/PAGE_LINK/g)).toHaveLength(1);
    expect(markdown.match(/SYNC_TASK_ID/g)).toHaveLength(1);
  });
});

test("the format rules name this list's categories and tags", async () => {
  const markdown = await markdownOf();
  expect(markdown).toContain("exactly one of Home, Garden");
  expect(markdown).toContain("#quick #waiting");
});

test("the table has the 12 columns and one row for each to-do", async () => {
  expect(tableUnder(await markdownOf(), "To-dos")).toEqual([
    "| ID | Task | Category | Tags | Priority | Status | Due | Next step | Links | Steps | Notes | Blocked by |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    "| T-001 | Plan the picnic | Home | #quick | P1 | In progress | 2030-06-01 | T-001.2 Invite two friends | [Park map](https://example.com/map) | see T-001 |  |  |",
    "| T-002 | Buy a blanket | Home |  | P2 | To do |  | Order one online |  |  |  |  |",
    "| T-003 | Water the tomatoes | Garden |  | P0 | To do |  | Fill the can (blocked by T-002) |  |  |  | T-002 |",
  ]);
});

test("Details holds a checklist for each to-do that has steps", async () => {
  const details = (await markdownOf()).split("\n## Details\n")[1]!.split("\n## History")[0]!.trim();
  expect(details).toBe(
    [
      "### T-001: Plan the picnic",
      "",
      "- [x] T-001.1 Pick a park",
      "- [ ] T-001.2 Invite two friends",
      "- [ ] T-001.3 Pack the basket (blocked by T-001.2, T-002)",
    ].join("\n"),
  );
});

test("History keeps its rows, newest first", async () => {
  expect(tableUnder(await markdownOf(), "History").slice(2)).toEqual([
    "| 2030-05-02 | T-001.1 | Step checked. Status: To do → In progress |",
    "| 2030-05-01 | T-001, T-002, T-003 | Created |",
  ]);
});

test("text from a to-do cannot break the table or turn into formatting", async () => {
  const list = linked();
  list.todos[1]!.task = "Choose *red* | blue <b>";
  list.todos[1]!.notes = "{{title}} $& [x](y)";
  const row = tableUnder(await markdownOf(list), "To-dos")[3]!;
  expect(row).toStartWith("| T-002 | Choose \\*red\\* \\| blue \\<b\\> | Home |");
  expect(row).toContain("| {{title}} $& \\[x\\](y) |");
});

test("a web address with brackets stays one link", async () => {
  const list = linked();
  list.todos[1]!.links = [{ text: "Wool", url: "https://example.com/wool_(fibre)" }];
  expect(await markdownOf(list)).toContain("[Wool](https://example.com/wool_%28fibre%29)");
});

test("a list without tags says so", async () => {
  expect(await markdownOf({ ...linked(), tags: [] })).toContain("This list uses none yet.");
});

test("nothing from the template is left unfilled", async () => {
  expect(await markdownOf()).not.toMatch(/\{\{\w+\}\}/);
});
