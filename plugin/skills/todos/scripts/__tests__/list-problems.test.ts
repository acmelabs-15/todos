import { describe, expect, test } from "bun:test";

import type { List } from "../list";
import { checkList } from "../list-problems";
import { entry, picnicList } from "./fixtures/lists";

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
        list.todos[0]!.history.push(
          entry("2025-05-01T15:00:00Z", { "T-001.7": { text: ["", "Find a ball"] } }),
        ),
      ),
    ).toContain(
      "T-001: the entry at 2025-05-01T15:00:00Z is about T-001.7, which is not here; nothing is ever deleted",
    ));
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
      [{ id: "T-002.1", text: "Order one online", done: false, blockedBy: [], order: 1 }],
      "T-002: one step alone is the to-do itself; add the others, or leave it out of a new list",
    ],
    [
      "steps",
      [{ id: "T-002.1", text: "", done: false, blockedBy: [], order: 1 }],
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
  const AT = "2025-05-03T08:00:00Z";
  /** An entry that says what the blanket's due date was before. */
  const dated = entry(AT, { "T-002": { due: ["2030-05-20", ""] } });
  const told = (more: object, change: (list: List) => void = () => {}) =>
    problemsAfter((list) => {
      change(list);
      list.todos[1]!.history.unshift({ ...dated, ...more });
    });
  test("is right when each entry says what the to-do had before and after", () =>
    expect(told({})).toEqual([]));
  test.each([
    [{ at: "2030-05-03" }, "at 2030-05-03 needs a time in UTC, such as 2030-03-29T10:30:00Z"],
    [{ by: " " }, `at ${AT} does not say who did it in by`],
    [{ changed: {} }, `at ${AT} does not say what changed`],
    [{ changed: { "T-001": { due: ["", ""] } } }, `at ${AT} is about T-001, which is not here`],
    [{ at: "2999-01-01T00:00:00Z" }, "at 2999-01-01T00:00:00Z has a time that is still to come"],
    [{ because: "T-010" }, `at ${AT} is because of T-010, which is not in the list`],
    [{ reverts: "2025-05-02T08:00:00Z" }, `at ${AT} reverts one at 2025-05-02T08:00:00Z`],
  ])("names an entry with %p", (part, problem) =>
    expect(told(part).join("\n")).toContain(`T-002: the entry ${problem}`),
  );
  test.each([
    [{ "T-002": { color: ["", ""] } }, "names color, which is not a fact of T-002"],
    [{ "T-002": { steps: [[], []] } }, "names steps, which is not a fact of T-002"],
    [{ "T-002": { due: [null, "2030-06-01"] } }, "needs the old and the new due of T-002"],
    [{ "T-002": { blockedBy: [3, []] } }, "needs the old and the new blockedBy of T-002"],
    [{ "T-002": { links: [[null], []] } }, "needs the old and the new links of T-002"],
    [{ everything: { due: ["", ""] } }, "is about everything, which is not an ID"],
  ])("leaves out a value that nobody could show or write back: %p", (changed, problem) => {
    const list = { ...picnicList() };
    list.todos[1]!.history.unshift({ ...dated, changed } as never);
    const read = checkList(list);
    expect(read.problems.map((each) => `${each.id}: ${each.problem}`)).toContainEqual(
      expect.stringContaining(`T-002: a History entry ${problem}`),
    );
    expect(read.list.todos[1]!.history[0]!.changed).toEqual({});
  });
  test("lets a change of the list be the cause of one in a to-do", () =>
    expect(told({ because: "list" })).toEqual([]));
  test("names two entries with the same time, because only one of them can be kept", () =>
    expect(
      problemsAfter((list) => list.todos[1]!.history.unshift(dated, structuredClone(dated))),
    ).toContain("T-002: two entries have the same time"));
  test("names a change that has no entry", () =>
    expect(problemsAfter((list) => (list.todos[0]!.history[0]!.changed = {}))).not.toEqual([]));
  test("can be about the list itself", () => {
    const tags = entry(AT, { list: { tags: [["#quick"], ["#quick", "#this-week"]] } });
    expect(problemsAfter((list) => list.history.push(tags))).toEqual([]);
    expect(problemsAfter((list) => list.history.push(dated)).join("\n")).toContain(
      "is about T-002, which is not here",
    );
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
