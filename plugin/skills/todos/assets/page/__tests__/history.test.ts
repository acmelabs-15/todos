import { describe, expect, test } from "bun:test";

import { added, entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Todo } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { effectsOf } from "../effects";
import { whenOf, ownHistory, search, wholeHistory } from "../history";
import type { Item } from "../history";

const about = (item: Item) =>
  item.moment
    ? `${item.todo.id}: ${Object.keys(item.moment.entry.changed).join(", ")}`
    : `${item.todo.id}: by ${item.effect.by}`;

describe("the time of an entry", () => {
  test("is the one in the list's time zone", () => {
    expect(whenOf("2025-06-01T03:00:00Z", "America/New_York", "2025-06-02")).toBe(
      "May 31, 11:00 PM",
    );
    expect(whenOf("2025-06-01T03:00:00Z", "Asia/Tokyo", "2025-06-02")).toBe("Jun 1, 12:00 PM");
  });
  test("has its year when it is another one", () =>
    expect(whenOf("2024-12-31T12:00:00Z", "UTC", "2025-06-02")).toBe("Dec 31, 2024, 12:00 PM"));
});

test("the whole history is every to-do's and the list's own, newest first", () => {
  const { todos } = picnicList();
  const history = [
    entry("2025-05-01T20:00:00Z", { list: { tags: [["#this-week"], ["#quick", "#this-week"]] } }),
  ];
  const list = { ...picnicList(), id: "list", steps: [], history } as unknown as Todo;
  expect(wholeHistory(todos, list).map(about)).toEqual([
    "T-001: T-001.1",
    "list: list",
    "T-001: T-001",
    "T-002: T-002",
    "T-003: T-003",
  ]);
});

test("the history of a to-do also has what another one did to it", () => {
  const { todos } = picnicList();
  const [, blanket, tomatoes] = todos;
  blanket!.steps[0]!.done = true;
  blanket!.history.unshift(entry("2025-05-03T08:00:00Z", { "T-002.1": { done: [false, true] } }));
  expect(ownHistory(tomatoes!, effectsOf(workOut(todos))).map(about)).toEqual([
    "T-003: by T-002",
    "T-003: T-003",
  ]);
});

test("an entry says when something changed after it that no entry has", () => {
  const { todos } = picnicList();
  const [, blanket] = todos;
  blanket!.due = "2025-06-03";
  blanket!.history.unshift(entry("2025-05-03T08:00:00Z", { "T-002": { due: ["", "2025-06-01"] } }));
  const shown = {
    items: ownHistory(blanket!, []),
    effects: [],
    isWhole: false,
    owner: "T-002",
    names: new Map(),
    timeZone: "UTC",
    today: "2025-06-01",
  };
  expect(search(shown, "the due date changed after this without")).toHaveLength(1);
});

describe("the search", () => {
  const [todo] = picnicList().todos;
  todo!.priority = "P0";
  todo!.steps[1]!.done = true;
  todo!.history = [
    entry("2025-05-14T12:00:00Z", { "T-001.2": { done: [false, true] } }),
    entry("2025-05-04T12:00:00Z", { "T-001": { priority: ["P2", "P0"] } }),
    added("T-001", "Plan the picnic", "2024-05-14T12:00:00Z"),
  ];
  const shown = {
    items: ownHistory(todo!, []),
    effects: [],
    isWhole: false,
    owner: "T-001",
    names: new Map([["T-001", "Plan the picnic"]]),
    timeZone: "UTC",
    today: "2025-06-01",
  };
  const found = (query: string) => search(shown, query).map(({ at }) => at.slice(0, 10));
  test("looks at the day, who did it and what changed", () => {
    expect(found("today")).toEqual(["2025-05-04"]);
    expect(found("FRIENDS")).toEqual(["2025-05-14"]);
    expect(found("claude")).toEqual(["2024-05-14"]);
    expect(found("may 14")).toEqual(["2025-05-14", "2024-05-14"]);
    expect(found("may 14 2024")).toEqual(["2024-05-14"]);
  });
  test("shows everything without words, and nothing when none fit", () => {
    expect(found("  ")).toHaveLength(3);
    expect(found("soil")).toEqual([]);
  });
});
