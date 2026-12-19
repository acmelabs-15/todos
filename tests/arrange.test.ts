import { describe, expect, test } from "bun:test";
import { arrange, dueText, everything, type Filter, neededFor, orderOf } from "../skills/todo/assets/page/arrange";
import type { List } from "../skills/todo/scripts/list";
import { workOut } from "../skills/todo/scripts/todo-rules";
import { picnicList } from "./lists";

type Change = (todos: List["todos"]) => void;
function worked(change: Change = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}
const finishBlanket: Change = (todos) => void (todos[1]!.steps[0]!.done = true);

describe("the order of the to-dos", () => {
  test("priority comes first, then the due date, then the ID", () => {
    const apart: Change = (todos) => {
      for (const todo of todos) for (const item of [todo, ...todo.steps]) item.blockedBy = [];
    };
    const order = (change: Change) => orderOf(worked((todos) => (apart(todos), change(todos))));
    expect(order(() => {})).toEqual(["T-003", "T-001", "T-002"]);
    expect(order((todos) => Object.assign(todos[1]!, { priority: "P1", due: "2030-05-20" }))).toEqual(["T-003", "T-002", "T-001"]);
    expect(order((todos) => Object.assign(todos[1]!, { priority: "P1" }))).toEqual(["T-003", "T-001", "T-002"]);
  });

  test("what blocks a to-do comes before it, and is as urgent as what it holds up", () => {
    // The blanket is only P2, but the P0 tomatoes wait for it.
    expect(orderOf(worked())).toEqual(["T-002", "T-003", "T-001"]);
  });

  test("urgency goes through a whole chain", () => {
    const chain: Change = (todos) => {
      todos[0]!.priority = "P3";
      todos[0]!.due = "";
      todos[0]!.steps[2]!.blockedBy = [];
      todos[1]!.blockedBy = ["T-001"];
    };
    expect(orderOf(worked(chain))).toEqual(["T-001", "T-002", "T-003"]);
  });

  test("a blocker that is done no longer moves anything", () => {
    expect(orderOf(worked((todos) => (finishBlanket(todos), (todos[1]!.priority = "P3"))))).toEqual(["T-003", "T-001", "T-002"]);
  });

  test("two to-dos that need a step of each other still both have a place", () => {
    const order = orderOf(
      worked((todos) => {
        todos[0]!.steps[2]!.blockedBy = ["T-002.1"];
        todos[1]!.steps.push({ id: "T-002.2", text: "Wash it", done: false, blockedBy: ["T-001.2"] });
      }),
    );
    expect(order.toSorted()).toEqual(["T-001", "T-002", "T-003"]);
  });
});

test("a to-do knows what waits for it", () => {
  expect(neededFor(worked())).toEqual(new Map([["T-002", ["T-001", "T-003"]]]));
  expect(neededFor(worked(finishBlanket))).toEqual(new Map());
});

const ids = (todos: { id: string }[]) => todos.map((todo) => todo.id);
function shown(filter: Partial<Filter> = {}, change?: Change) {
  const { open, done } = arrange(worked(change), ["T-001", "T-002", "T-003"], { ...everything, ...filter });
  return { open: ids(open), done: ids(done) };
}

describe("which to-dos show", () => {
  test("the open ones, in the order they are given", () => {
    expect(shown()).toEqual({ open: ["T-001", "T-002", "T-003"], done: [] });
  });
  test("done ones only when they are asked for", () => {
    expect(shown({}, finishBlanket)).toEqual({ open: ["T-001", "T-003"], done: [] });
    expect(shown({ showDone: true }, finishBlanket)).toEqual({ open: ["T-001", "T-003"], done: ["T-002"] });
  });
  test("one that was just finished stays where it was", () => {
    expect(shown({ keep: new Set(["T-002"]) }, finishBlanket).open).toEqual(["T-001", "T-002", "T-003"]);
  });
  test("by category", () => expect(shown({ category: "Garden" }).open).toEqual(["T-003"]));
  test("by every chosen tag", () => {
    expect(shown({ tags: ["#quick"] }).open).toEqual(["T-001"]);
    expect(shown({ tags: ["#quick", "#other"] }).open).toEqual([]);
  });
  test.each([["blanket"], ["ORDER one"], ["t-002"], ["  online "]])("by the words %p, wherever they stand", (query) => {
    expect(shown({ query }).open).toEqual(["T-002"]);
  });
  test("by words in notes and in what it waits on", () => {
    expect(shown({ query: "shade" }).open).toEqual(["T-001"]);
    expect(shown({ query: "permit" }, (todos) => (todos[0]!.waitingOn = "The permit")).open).toEqual(["T-001"]);
  });
});

describe("a due date in words", () => {
  test.each([
    ["2030-05-30", "2 days late", true],
    ["2030-05-31", "1 day late", true],
    ["2030-06-01", "Due today", true],
    ["2030-06-02", "Due tomorrow", false],
    ["2030-06-05", "Due Wednesday", false],
    ["2030-06-20", "Due Jun 20", false],
    ["2031-01-04", "Due Jan 4, 2031", false],
  ])("%s is %p", (due, text, urgent) => expect(dueText(due, "2030-06-01")).toEqual({ text, urgent }));
});
