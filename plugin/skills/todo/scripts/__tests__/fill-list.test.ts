import { describe, expect, test } from "bun:test";

import { fillList } from "../fill-list";
import type { List } from "../list";
import { picnicList } from "./fixtures/lists";

test("a whole list comes back as it is", () => {
  expect(fillList(picnicList())).toEqual({ list: picnicList(), problems: [] });
});

test("null is a part of the wrong kind, not one that is left out", () => {
  const list = { ...picnicList(), title: null };
  const [first, ...others] = picnicList().todos;
  const steps = [{ ...first!.steps[0], done: null }];
  expect(fillList({ ...list, todos: [{ ...first, steps }, ...others] }).problems).toEqual([
    { id: "list", problem: "title is not text" },
    { id: "T-001.1", problem: "done is not true or false" },
  ]);
});

test("a part that is left out comes back blank, so that everything built from the list can read it", () => {
  const { list, problems } = fillList({
    todos: [{ id: "T-001", title: "Sweep", steps: [{ id: "T-001.1", text: "Find the broom" }] }],
  });
  expect(list).toMatchObject({ title: "", categories: [], history: [] });
  expect(list.todos[0]).toMatchObject({
    tags: [],
    details: "",
    blockedBy: [],
    steps: [{ done: false, blockedBy: [] }],
  });
  expect(problems).toEqual([]);
});

/** Puts one value of the wrong kind in the invented list, and returns what it is told. */
function problemsAfter(change: (list: List) => void) {
  const list = picnicList();
  change(list);
  return fillList(list).problems.map(({ id, problem }) => `${id}: ${problem}`);
}

describe("a part of the wrong kind is a problem", () => {
  test.each([["title", null, "list: title is not text"]])(
    "in the list: %s %p",
    (part, value, problem) =>
      expect(problemsAfter((list) => Object.assign(list, { [part]: value }))).toEqual([problem]),
  );

  test.each([
    ["tags", "#quick", "T-002: tags is not a list"],
    ["blockedBy", "T-001", "T-002: blockedBy is not a list"],
    ["blockedBy", [7], "T-002: blockedBy has something that is not text"],
    ["details", 5, "T-002: details is not text"],
    ["steps", [null], "T-002: steps has something that is not a step"],
    [
      "steps",
      [{ id: "T-002.1", text: "Buy", done: "false", blockedBy: [] }],
      "T-002.1: done is not true or false",
    ],
  ])("in a to-do: %s %p", (part, value, problem) =>
    expect(problemsAfter((list) => Object.assign(list.todos[1]!, { [part]: value }))).toEqual([
      problem,
    ]),
  );
});
