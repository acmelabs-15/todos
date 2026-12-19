import { describe, expect, test } from "bun:test";

import { finishBlanket, ids, worked } from "../../../scripts/__tests__/fixtures/lists";
import type { ListChange } from "../../../scripts/__tests__/fixtures/lists";
import { arrange, everything } from "../arrange";
import type { Filter } from "../arrange";
import { cardGroups, placesOf, sortSays, withNew } from "../sorts";
import type { Sort } from "../sorts";

describe("the list", () => {
  const groups = (
    by: Sort["by"],
    filter: Partial<Filter> = {},
    change?: ListChange,
    order: Sort["order"] = "ascending",
  ) => {
    const todos = worked(change);
    const places = placesOf(todos, { by, order }, "2030-05-30");
    return cardGroups(arrange(todos, places, { ...everything, ...filter }), places).map((group) => [
      group.label,
      ...ids(group.todos),
    ]);
  };
  const dates =
    (...due: string[]): ListChange =>
    (todos) => {
      for (const [index, todo] of todos.entries()) {
        todo.due = due[index]!;
      }
    };
  const titles =
    (...all: string[]): ListChange =>
    (todos) => {
      for (const [index, todo] of todos.entries()) {
        todo.title = all[index]!;
      }
    };

  test("stands under the priorities, and a blocker under the one of what it holds up", () => {
    // The blanket is only P2, but it blocks the P0 tomatoes.
    expect(groups("priority")).toEqual([
      ["Today", "T-002", "T-003"],
      ["Now", "T-001"],
    ]);
  });
  test("sorts by status, with the most urgent first in each", () => {
    expect(groups("status")).toEqual([
      ["In progress", "T-002"],
      ["Blocked", "T-003", "T-001"],
    ]);
    const apart: ListChange = (todos) => {
      finishBlanket(todos);
      todos[2]!.steps[1]!.done = false;
    };
    expect(groups("status", {}, apart)).toEqual([
      ["To do", "T-003"],
      ["In progress", "T-001"],
    ]);
  });
  test("sorts by due date, with a label for when that is", () => {
    expect(groups("due", {}, dates("2030-06-06", "2030-05-29", "2030-05-30"))).toEqual([
      ["Late", "T-002"],
      ["Today", "T-003"],
      ["In the next 7 days", "T-001"],
    ]);
    expect(groups("due", {}, dates("2030-06-07", "", "2030-05-31"))).toEqual([
      ["Tomorrow", "T-003"],
      ["Later", "T-001"],
      ["No due date", "T-002"],
    ]);
  });
  test("sorts by title the way a person does, with 9 before 10, under the first letters", () => {
    expect(groups("title", {}, titles("10 cups", " Éclairs", "9 cups"))).toEqual([
      ["#", "T-003", "T-001"],
      ["E", "T-002"],
    ]);
    expect(groups("title", {}, titles("wash up", "Warm the pot", "air the tent"))).toEqual([
      ["A", "T-003"],
      ["W", "T-002", "T-001"],
    ]);
  });
  test("has what is done at the end, however it is sorted", () => {
    for (const sort of ["priority", "status", "due", "title"] as const) {
      expect(groups(sort, { statuses: [] }, finishBlanket).at(-1)).toEqual(["Done", "T-002"]);
    }
    expect(groups("title", { query: "zzz" })).toEqual([]);
  });
  test("turns around in descending order, and has what is done and what has no date still at the end", () => {
    const down = (by: Sort["by"], filter: Partial<Filter> = {}, change?: ListChange) =>
      groups(by, filter, change, "descending");
    // A blocker still stands before what it blocks.
    expect(down("priority")).toEqual([
      ["Now", "T-001"],
      ["Today", "T-002", "T-003"],
    ]);
    expect(down("status").map(([label]) => label)).toEqual(["Blocked", "In progress"]);
    expect(down("due", {}, dates("", "2030-05-29", "2030-06-30"))).toEqual([
      ["Later", "T-003"],
      ["Late", "T-002"],
      ["No due date", "T-001"],
    ]);
    expect(down("title", {}, titles("9 cups", "Air the tent", "10 cups"))).toEqual([
      ["A", "T-002"],
      ["#", "T-003", "T-001"],
    ]);
    for (const by of ["priority", "status", "due", "title"] as const) {
      expect(down(by, { statuses: [] }, finishBlanket).at(-1)).toEqual(["Done", "T-002"]);
    }
  });
  test("says what it is sorted by, and the order when it is not the usual one", () => {
    expect(sortSays({ by: "due", order: "ascending" })).toBe("Sorted by due date");
    expect(sortSays({ by: "due", order: "descending" })).toBe("Sorted by due date, descending");
  });
  test("keeps a to-do where it is while the person works", () => {
    const before = placesOf(worked(), { by: "status", order: "ascending" }, "2030-05-30");
    const filter = { ...everything, keep: new Set(["T-002"]) };
    expect(
      cardGroups(arrange(worked(finishBlanket), before, filter), before).map(({ label, todos }) => [
        label,
        ...ids(todos),
      ]),
    ).toContainEqual(["In progress", "T-002"]);
  });
});

test("a new to-do gets its place, and no other one moves, also one that changed", () => {
  const sort = { by: "priority", order: "ascending" } as const;
  const apart: ListChange = (todos) => {
    todos[0]!.steps[2]!.blockedBy = [];
    todos[2]!.blockedBy = [];
  };
  const before = placesOf(worked(apart), sort, "2030-05-30");
  expect(ids(before)).toEqual(["T-003", "T-001", "T-002"]);
  const after = worked((todos) => {
    apart(todos);
    // The person made the blanket the most urgent, and then Claude adds two to-dos.
    todos[1]!.priority = "P0";
    const fresh = (id: string, priority: "P0" | "P1") =>
      todos.push({ ...structuredClone(todos[2]!), id, priority, due: "" });
    fresh("T-004", "P0");
    fresh("T-005", "P1");
  });
  expect(withNew(before, after, sort, "2030-05-30")).toEqual([
    { id: "T-003", label: "Today" },
    { id: "T-004", label: "Today" },
    { id: "T-001", label: "Now" },
    { id: "T-005", label: "Now" },
    { id: "T-002", label: "Soon" },
  ]);
  expect(withNew(before, worked(apart), sort, "2030-05-30")).toBe(before);
});
