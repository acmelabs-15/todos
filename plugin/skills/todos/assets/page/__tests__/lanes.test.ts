import { describe, expect, test } from "bun:test";

import { finishBlanket, ids, worked } from "../../../scripts/__tests__/fixtures/lists";
import type { ListChange } from "../../../scripts/__tests__/fixtures/lists";
import { byLane, latestFirst } from "../lanes";
import type { Grouping } from "../lanes";

describe("the lanes of the Status view", () => {
  const list = { categories: ["Garden", "Home", "Errands"], today: "2030-05-30" };
  const lanes = (change?: ListChange, grouping: Grouping = "category") =>
    byLane(worked(change), grouping, list).map(({ name, groupsColumns }) => [
      name,
      ...groupsColumns
        .filter(({ todos }) => todos.length)
        .map(({ status, todos }) => `${status}: ${ids(todos).join(",")}`),
    ]);
  test("puts each to-do in its category's lane and its status's groupsColumn, and leaves empty lanes out", () => {
    expect(lanes()).toEqual([
      ["Garden", "Blocked: T-003"],
      ["Home", "In progress: T-002", "Blocked: T-001"],
    ]);
    expect(lanes(finishBlanket)).toContainEqual(["Home", "In progress: T-001", "Done: T-002"]);
  });
  test("has a groupsColumn for every status in every lane, because a card can go there", () => {
    for (const { groupsColumns } of byLane(worked(), "category", list)) {
      expect(groupsColumns.map(({ status }) => status)).toEqual([
        "To do",
        "In progress",
        "Blocked",
        "Done",
      ]);
    }
  });
  test("can have a lane for each priority, also for one that no to-do has, because a card can go there", () => {
    expect(lanes(undefined, "priority")).toEqual([
      ["Today", "Blocked: T-003"],
      ["Now", "Blocked: T-001"],
      ["Soon", "In progress: T-002"],
      ["Someday"],
    ]);
  });
  test("can have a lane for when things are due, where what is done is not called late", () => {
    const dates: ListChange = (todos) => {
      finishBlanket(todos);
      for (const [index, due] of ["2030-05-29", "2030-05-28", ""].entries()) {
        todos[index]!.due = due;
      }
    };
    expect(lanes(dates, "due")).toEqual([
      ["Before today", "In progress: T-001", "Done: T-002"],
      ["No due date", "In progress: T-003"],
    ]);
  });
  test("has a last lane for a category that the list doesn't have, where nothing can be dropped", () => {
    const lost: ListChange = (todos) => {
      todos[0]!.category = "Kitchen";
      todos[1]!.category = "";
    };
    expect(lanes(lost).at(-1)).toEqual(["No category", "In progress: T-002", "Blocked: T-001"]);
    expect(byLane(worked(lost), "category", list).at(-1)!.gives).toBeUndefined();
  });
  test("can have all to-dos in one lane without a name", () => {
    expect(lanes(undefined, "none")).toEqual([["", "In progress: T-002", "Blocked: T-001,T-003"]]);
  });
  test("gives a to-do that comes from another lane its category or its priority, and never a date", () => {
    const gives = (grouping: Grouping) =>
      byLane(worked(), grouping, list).map((lane) => lane.gives);
    expect(gives("category")).toContainEqual({ fact: "category", value: "Home" });
    expect(gives("priority").at(-1)).toEqual({ fact: "priority", value: "P3" });
    expect([...gives("due"), ...gives("none")].some(Boolean)).toBe(false);
  });
  test("puts what changed last first, and keeps all of them", () => {
    const todos = worked();
    expect(ids(latestFirst(todos))[0]).toBe("T-001");
    expect(latestFirst(todos)).toHaveLength(3);
  });
});
