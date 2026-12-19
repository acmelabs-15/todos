import { describe, expect, test } from "bun:test";
import { findProblems } from "../skills/todo/scripts/list-problems";
import { picnicList } from "./lists";

/** Breaks one thing in the invented list, and returns what the checker says. */
function problemsAfter(change: (list: any) => void) {
  const list = picnicList();
  change(list);
  return findProblems(list).map(({ id, problem }) => `${id}: ${problem}`);
}

test("a list that follows the format has no problem", () => {
  expect(findProblems(picnicList())).toEqual([]);
});

describe("IDs", () => {
  test("names an ID that two to-dos share", () => {
    expect(problemsAfter((list) => (list.todos[2].id = "T-002"))).toContain("T-002: two to-dos use this ID");
  });
  test("names an ID that is written another way", () => {
    expect(problemsAfter((list) => (list.todos[1].id = "T-2"))).toContain("T-2: a to-do's ID looks like T-001");
  });
  test("names a step whose ID belongs to another to-do", () => {
    expect(problemsAfter((list) => (list.todos[0].steps[1].id = "T-002.2"))).toContain(
      "T-002.2: a step of T-001 has an ID like T-001.1",
    );
  });
  test("names a to-do that History has and the list lost", () => {
    expect(problemsAfter((list) => list.history.push({ date: "2030-05-01", id: "T-009", change: "Created" }))).toContain(
      "T-009: History has this ID, and the list does not; to-dos are never deleted",
    );
  });
});

describe("values", () => {
  test.each([
    ["category", "Work", "T-002: category is Work; this list has Home, Garden"],
    ["priority", "High", "T-002: priority is High; use P0, P1, P2, P3"],
    ["status", "Doing", "T-002: status is Doing; use To do, In progress, Waiting, Done"],
    ["due", "June 1", "T-002: due is June 1; use YYYY-MM-DD or leave it blank"],
    ["due", "2030-02-31", "T-002: due is 2030-02-31; use YYYY-MM-DD or leave it blank"],
    ["tags", ["#later"], "T-002: tag #later is not one of this list's tags"],
    ["task", "", "T-002: task is blank"],
    ["nextStep", "", "T-002: next step is blank, and the to-do is not done"],
    ["notes", "two\nlines", "T-002: notes has a line break"],
    ["links", [{ text: "Shop", url: "javascript:alert(1)" }], "T-002: link Shop needs a web address"],
  ])("names a wrong %s: %p", (field, value, problem) => {
    expect(problemsAfter((list) => (list.todos[1][field] = value))).toContain(problem);
  });
});

describe("blockers", () => {
  test("names a blocker that is not in the list", () => {
    expect(problemsAfter((list) => (list.todos[2].blockedBy = ["T-010"]))).toContain(
      "T-003: blocked by T-010, which is not in the list",
    );
  });
  test("names a blocker that is finished", () => {
    const problems = problemsAfter((list) => Object.assign(list.todos[1], { status: "Done", nextStep: "" }));
    expect(problems).toContain("T-003: T-002 is done; clear it from blocked by");
    expect(problems).toContain("T-001.3: T-002 is done; clear it from blocked by");
  });
  test("leaves a finished step's blockers alone", () => {
    const problems = problemsAfter((list) => (list.todos[0].steps[0].blockedBy = ["T-001.2"]) && (list.todos[0].steps[1].done = true));
    expect(problems).not.toContain("T-001.1: T-001.2 is done; clear it from blocked by");
  });
  test("shows a circle of to-dos that wait for each other", () => {
    expect(problemsAfter((list) => (list.todos[1].blockedBy = ["T-003"]))).toContain(
      "T-002: blockers go in a circle: T-002 → T-003 → T-002",
    );
  });
  test("shows a circle between a step and its own to-do", () => {
    expect(problemsAfter((list) => (list.todos[0].steps[1].blockedBy = ["T-001"]))).toContain(
      "T-001: blockers go in a circle: T-001 → T-001.2 → T-001",
    );
  });
});

describe("cells that follow from others", () => {
  test("names a status that the steps do not give", () => {
    expect(problemsAfter((list) => (list.todos[0].status = "To do"))).toContain(
      "T-001: status is To do; its steps make it In progress",
    );
  });
  test("names a next step that is out of date", () => {
    expect(problemsAfter((list) => (list.todos[0].nextStep = "T-001.1 Pick a park"))).toContain(
      'T-001: next step should be "T-001.2 Invite two friends"',
    );
  });
});

describe("History", () => {
  test("names a to-do with no History row", () => {
    expect(problemsAfter((list) => (list.history[1].id = "T-001, T-002"))).toContain("T-003: no History row");
  });
  test("reads a row that covers a range of to-dos", () => {
    expect(problemsAfter((list) => (list.history[1].id = "T-001 to T-003"))).toEqual([]);
  });
  test("names a newest row that is not at the top", () => {
    expect(problemsAfter((list) => list.history.reverse())).toContain("History: the newest row is not at the top");
  });
  test("accepts older rows out of order, because History is never edited", () => {
    const row = (date: string) => ({ date, id: "T-001", change: "Notes changed" });
    expect(problemsAfter((list) => list.history.unshift(row("2030-06-03"), row("2030-06-01"), row("2030-06-02")))).toEqual([]);
  });
});

test("a list with parts missing gets problems, not a crash", () => {
  expect(findProblems({ todos: [{ id: "T-001", task: "Sweep" }] } as any).length).toBeGreaterThan(0);
  expect(findProblems({} as any)).toEqual([{ id: "list", problem: "todos is missing" }]);
});
