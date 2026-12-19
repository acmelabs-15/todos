import { describe, expect, test } from "bun:test";
import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { pageDocuments } from "../../../scripts/build-page";
import { joinHistory, readList, readChanges, readTodos } from "../documents";

describe("the to-dos of the page's database", () => {
  test("come back as they were written", () => {
    expect(readTodos(picnicList().todos)).toEqual({ todos: picnicList().todos, damaged: [] });
  });
  test("can be without steps", () => {
    const [first] = picnicList().todos;
    expect(readTodos([{ ...first, steps: [], done: true }])).toMatchObject({ todos: [{ steps: [], done: true }], damaged: [] });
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

test("a to-do or a step with an ID that can't be one is left out, and it is named", () => {
  const [first, second] = picnicList().todos;
  const [step, ...steps] = first!.steps;
  const { todos, damaged } = readTodos([{ ...first, steps: [{ ...step, id: 'T-001.1"]' }, ...steps] }, { ...second, id: 'T-0"02' }]);
  expect(todos.map(({ id }) => id)).toEqual(["T-001"]);
  expect(todos[0]!.steps).toEqual(steps);
  expect(damaged).toEqual(["T-001", 'T-0"02']);
});

test.each(["trig_1 OR trig_2", "another task", 7])("a sync task called %s is none, so that the page never starts something else", (syncTaskId) => {
  expect(readList({ syncTaskId }).syncTaskId).toBe("");
  expect(readList({ syncTaskId: "trig_123" }).syncTaskId).toBe("trig_123");
});

test("what the page knows about the list survives an unknown time zone", () => {
  const about = pageDocuments(picnicList(), "2030-05-02T12:00:00.000Z")["meta/list"] as Record<string, unknown>;
  expect(readList(about)).toMatchObject({ timeZone: "America/New_York", categories: ["Home", "Garden"], syncedAt: "2030-05-02T12:00:00.000Z" });
  expect(readList({ ...about, timeZone: "East Coast", tags: "none" })).toMatchObject({ timeZone: "", tags: [] });
});

test("a change that names no step or to-do, or holds something else than its fact can, is left out", () => {
  const at = "2030-06-01T12:00:00.000Z";
  const right = [
    { id: "T-001.2", fact: "done", value: true, at },
    { id: "T-004", fact: "done", value: false, at },
    { id: "T-004", fact: "started", value: true, at },
    { id: "T-004", fact: "priority", value: "P0", at },
    { id: "T-004", fact: "suggestion", value: "", at },
    { id: "T-004", fact: "review", value: "T-001, T-002", at },
    { id: "T-004", fact: "blockedBy", value: "T-001, T-002.1", at },
    { id: "T-004.2", fact: "blockedBy", value: "", at },
  ];
  const wrong = [
    { id: "T-4", fact: "done", value: true, at },
    { id: "T-001", fact: "done", value: "yes", at },
    { id: "T-001.2", fact: "started", value: true, at },
    { id: "T-001", fact: "priority", value: "High", at },
    { id: "T-001", fact: "suggestion", value: "Send mail", at },
    { id: "T-001", fact: "review", value: "all of them", at },
    { id: "T-001", fact: "blockedBy", value: "the soil", at },
    { id: "T-001", fact: "title", value: "New", at },
    { id: "T-001", fact: "toString", value: "", at },
  ];
  expect(readChanges([...wrong, ...right]) as object[]).toEqual(right);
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

test("the page holds no more than the newest 500 rows of History, however many runs added some", () => {
  const added = Array.from({ length: 600 }, (_, index) => ({ id: String(20300601000000 + index), data: { rows: [{ date: "2030-06-01", id: "T-001", change: `Change ${index}` }] } }));
  const { rows, hasOlder } = joinHistory({ rows: [], hasOlder: false }, added);
  expect([rows.length, rows[0]!.change, hasOlder]).toEqual([500, "Change 599", true]);
});
