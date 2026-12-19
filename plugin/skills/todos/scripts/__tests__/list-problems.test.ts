import { describe, expect, test } from "bun:test";

import type { List } from "../list";
import { checkList } from "../list-problems";
import { picnicList, row } from "./fixtures/lists";

/** Breaks one thing in the invented list, and returns what the checker says. */
function problemsAfter(change: (list: List) => void) {
  const list = picnicList();
  change(list);
  return checkList(list).problems.map(({ id, problem }) => `${id}: ${problem}`);
}

test("a list that follows the format has no problem", () => {
  expect(checkList(picnicList())).toEqual({ list: picnicList(), problems: [] });
});

describe("IDs", () => {
  test("names an ID that two to-dos share", () =>
    expect(problemsAfter((list) => (list.todos[2]!.id = "T-002"))).toContain(
      "T-002: two to-dos use this ID",
    ));
  test("names an ID that is written another way", () =>
    expect(problemsAfter((list) => (list.todos[1]!.id = "T-2"))).toContain(
      "T-2: a to-do's ID looks like T-001",
    ));
  test("names a step whose ID belongs to another to-do", () =>
    expect(problemsAfter((list) => (list.todos[0]!.steps[1]!.id = "T-002.2"))).toContain(
      "T-002.2: a step of T-001 has an ID like T-001.1",
    ));
  test("names a step ID that is used twice", () =>
    expect(problemsAfter((list) => (list.todos[0]!.steps[1]!.id = "T-001.1"))).toContain(
      "T-001.1: two steps use this ID",
    ));
  test("names a step that History has and the to-do lost", () =>
    expect(
      problemsAfter((list) =>
        list.todos[0]!.history.push(row("2030-05-01T14:00:00Z", "T-001.7", "Added")),
      ),
    ).toContain("T-001: History has T-001.7, which is not here; nothing is ever deleted"));
});

describe("values", () => {
  test.each([
    ["category", "Work", "T-002: category is Work; this list has Home, Garden"],
    ["category", "", "T-002: category is blank; this list has Home, Garden"],
    ["priority", "High", "T-002: priority is High; use P0, P1, P2, P3"],
    ["due", "June 1", "T-002: due is June 1; use YYYY-MM-DD"],
    ["due", "2030-02-31", "T-002: due is 2030-02-31; use YYYY-MM-DD"],
    ["tags", ["#later"], "T-002: tag #later is not one of this list's tags"],
    ["title", " ", "T-002: the title is blank"],
    [
      "externalBlockers",
      [{ text: "a\nb", url: "" }],
      "T-002: an external blocker has a line break",
    ],
    ["externalBlockers", [{ text: " ", url: "" }], "T-002: an external blocker has no name"],
    [
      "externalBlockers",
      [{ text: "The order", url: "shop" }],
      "T-002: external blocker The order needs a web address, or none",
    ],
    [
      "links",
      [{ text: "Shop", url: "javascript:alert(1)" }],
      "T-002: link Shop needs a web address",
    ],
    ["suggestion", "two\nlines", "T-002: the suggestion has a line break"],
    ["title", "two\nlines", "T-002: the title has a line break"],
    [
      "links",
      [{ text: "Shop", url: "https://example.com/<b>" }],
      "T-002: link Shop needs a web address",
    ],
    ["done", true, "T-002: done is only for a to-do without steps; check its steps instead"],
    [
      "steps",
      [{ id: "T-002.1", text: "", done: false, blockedBy: [] }],
      "T-002.1: the step is blank",
    ],
  ])("names a wrong %s: %p", (fact, value, problem) =>
    expect(problemsAfter((list) => Object.assign(list.todos[1]!, { [fact]: value }))).toContain(
      problem,
    ),
  );

  test("names a time zone that does not exist", () =>
    expect(problemsAfter((list) => (list.timeZone = "East Coast"))).toContain(
      "list: time zone is East Coast; use a name such as America/New_York",
    ));
});

describe("the list itself", () => {
  test.each([
    ["title", "", "list: the title is blank"],
    ["categories", ["Home\nyard", "Garden"], "list: a category has a line break"],
    ["categories", ["Home", ""], "list: a category is blank"],
    ["tags", ["quick"], "list: tag quick is not # and one word"],
    ["tags", ["#this week"], "list: tag #this week is not # and one word"],
  ])("names a wrong %s: %p", (part, value, problem) =>
    expect(problemsAfter((list) => Object.assign(list, { [part]: value }))).toContain(problem),
  );
});

describe("blockers", () => {
  test("names a blocker that is not in the list", () =>
    expect(problemsAfter((list) => (list.todos[2]!.blockedBy = ["T-010"]))).toContain(
      "T-003: blocked by T-010, which is not in the list",
    ));
  test("shows a circle of to-dos that wait for each other", () =>
    expect(problemsAfter((list) => (list.todos[1]!.blockedBy = ["T-003"]))).toContain(
      "T-002: blockers go in a circle: T-002 → T-003 → T-002",
    ));
  test("shows each circle once", () =>
    expect(problemsAfter((list) => (list.todos[1]!.blockedBy = ["T-003"]))).toHaveLength(1));
  test("shows a circle between a step and its own to-do", () =>
    expect(problemsAfter((list) => (list.todos[0]!.steps[1]!.blockedBy = ["T-001"]))).toContain(
      "T-001: blockers go in a circle: T-001 → T-001.2 → T-001",
    ));
});

describe("History", () => {
  const changed = { at: "2030-05-03T08:00:00Z", id: "T-002", change: "Title changed" };
  test.each([
    [
      { at: "2030-05-03" },
      "T-002: History has the time 2030-05-03; use UTC, such as 2030-03-29T10:30:00Z",
    ],
    [
      { at: "2030-05-03T08:00:00-07:00" },
      "T-002: History has the time 2030-05-03T08:00:00-07:00; use UTC, such as 2030-03-29T10:30:00Z",
    ],
    [{ change: " " }, "T-002: a History row does not say what changed"],
    [{ id: "T-001" }, "T-002: History has T-001, which is not here; nothing is ever deleted"],
    [{ id: "everything" }, "T-002: History has the ID everything"],
  ])("names a row with %p", (part, problem) =>
    expect(problemsAfter((list) => list.todos[1]!.history.push({ ...changed, ...part }))).toEqual([
      problem,
    ]),
  );
  test("can be about the list itself, and then names no to-do", () => {
    expect(
      problemsAfter((list) => list.history.push({ ...changed, id: "", change: "Tag added" })),
    ).toEqual([]);
    expect(problemsAfter((list) => list.history.push(changed))).toEqual([
      "list: History has T-002, which is not here; nothing is ever deleted",
    ]);
  });
  test("can be missing, because a new list has none yet", () =>
    expect(problemsAfter((list) => (list.todos[1]!.history = []))).toEqual([]));
});

test("names a to-do to review that is not in the list", () =>
  expect(problemsAfter((list) => (list.todos[1]!.review = ["T-003", "T-010"]))).toEqual([
    "T-002: review names T-010, which is not in the list",
  ]));

test.each([[null], [[]], ["a list"], [{}]])("%p gets a problem, not a crash", (value) =>
  expect(checkList(value).problems).toEqual([{ id: "list", problem: "todos is missing" }]),
);
