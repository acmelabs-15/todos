import { describe, expect, test } from "bun:test";
import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { pageDocuments } from "../../../scripts/build-page";
import { joinHistory, readList, readTicks, readTodos } from "../documents";

describe("the to-dos of the page's database", () => {
  test("come back as they were written", () => {
    expect(readTodos(picnicList().todos)).toEqual({ todos: picnicList().todos, damaged: [] });
  });
  test.each([
    ["steps", undefined],
    ["tags", undefined],
    ["title", 7],
    ["due", "soon"],
  ])("can still be drawn when one has a wrong %s, and it is named", (part, value) => {
    const [first, ...others] = picnicList().todos;
    const { todos, damaged } = readTodos([{ ...first, [part]: value }, ...others]);
    expect(todos).toHaveLength(3);
    expect(todos[0]).toMatchObject({ id: "T-001" });
    expect(todos[0]!.due).toBe(part === "due" ? "" : "2030-06-01");
    expect(damaged).toEqual(part === "tags" ? [] : ["T-001"]);
  });
});

test("what the page knows about the list survives an unknown time zone", () => {
  const about = pageDocuments(picnicList(), "2030-05-02T12:00:00.000Z")["meta/list"] as Record<string, unknown>;
  expect(readList(about)).toMatchObject({ timeZone: "America/New_York", categories: ["Home", "Garden"], syncedAt: "2030-05-02T12:00:00.000Z" });
  expect(readList({ ...about, timeZone: "East Coast", tags: "none" })).toMatchObject({ timeZone: "", tags: [] });
});

test("a tick that names no step or says nothing is left out", () => {
  const right = { id: "T-001.2", done: true, at: "2030-06-01T12:00:00.000Z" };
  expect(readTicks([right, { ...right, id: "T-001" }, { ...right, done: "yes" }])).toEqual([right]);
});

test("History rows that were added later stand before the ones the page was built with, the newest first", () => {
  const row = (change: string) => ({ date: "2030-06-01", id: "T-001", change });
  const added = [
    { id: "20300601093000", data: { rows: [row("second")] } },
    { id: "20300602080000", data: { rows: [row("fourth"), row("third")] } },
    { id: "20300603080000", data: { rows: "none" } },
  ];
  expect(joinHistory({ rows: [row("first")], hasOlder: true }, added)).toEqual({
    rows: [row("fourth"), row("third"), row("second"), row("first")],
    hasOlder: true,
  });
});
