import { describe, expect, test } from "bun:test";
import { arrange, byLane, cardGroups, activeFilters, dueFact, dueText, everything, type Filter, pageOf, pageWith, related, withoutMenu } from "../arrange";
import type { List } from "../../../scripts/list";
import { type Status, workOut } from "../../../scripts/todo-rules";
import { picnicList } from "../../../scripts/__tests__/fixtures/lists";

const ids = (todos: { id: string }[]) => todos.map((todo) => todo.id);
type Change = (todos: List["todos"]) => void;
function worked(change: Change = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}
const finishBlanket: Change = (todos) => void (todos[1]!.steps[0]!.done = true);

function shown(filter: Partial<Filter> = {}, change?: Change) {
  const { open, done } = arrange(worked(change), ["T-001", "T-002", "T-003"], { ...everything, ...filter });
  return { open: ids(open), done: ids(done) };
}

describe("what a to-do's detail links to", () => {
  test("is what blocks it or one of its steps, and what it blocks", () => {
    const todos = worked();
    expect(ids(related(todos, "T-001").blockedBy)).toEqual(["T-002"]);
    expect(ids(related(todos, "T-002").blocks)).toEqual(["T-001", "T-003"]);
    expect(related(todos, "T-003").blocks).toEqual([]);
  });
  test("stays the same when a blocker is done, so that the chain can still be followed", () => {
    expect(ids(related(worked(finishBlanket), "T-003").blockedBy)).toEqual(["T-002"]);
  });
  test("leaves out the to-do itself when one of its steps waits for another", () => {
    const own: Change = (todos) => void (todos[0]!.steps[2]!.blockedBy = ["T-001.2"]);
    expect(related(worked(own), "T-001")).toEqual({ blockedBy: [], blocks: [] });
  });
});

describe("the list", () => {
  const groups = (sort: "priority" | "due" | "title", filter: Partial<Filter> = {}, change?: Change) =>
    cardGroups(arrange(worked(change), ["T-002", "T-001", "T-003"], { ...everything, ...filter }), sort, filter.category ?? "").map(({ name, todos }) => [name, ...ids(todos)]);
  const titles: Change = (todos) => todos.forEach((todo, index) => (todo.title = ["Wash 10 cups", "Wash 9 cups", "Air the tent"][index]!));
  test("keeps the order it is given, by priority, under one heading", () => {
    expect(groups("priority")).toEqual([["3 to do, by priority", "T-002", "T-001", "T-003"]]);
    expect(groups("priority", { category: "Home" })).toEqual([["2 to do in Home, by priority", "T-002", "T-001"]]);
  });
  test("sorts by title the way a person does, with 9 before 10", () => {
    expect(groups("title", {}, titles)).toEqual([["3 to do, by title", "T-003", "T-002", "T-001"]]);
  });
  test("sorts by due date in one list, with the ones that have none at the end", () => {
    const dates: Change = (todos) => todos.forEach((todo, index) => (todo.due = ["2030-07-01", "", "2030-05-30"][index]!));
    expect(groups("due", {}, dates)).toEqual([["3 to do, by due date", "T-003", "T-001", "T-002"]]);
  });
  test("puts what is done at the end, and leaves empty groups out", () => {
    expect(groups("due", { statuses: [] }, finishBlanket)).toEqual([["2 to do, by due date", "T-001", "T-003"], ["1 done", "T-002"]]);
    expect(groups("title", { query: "zzz" })).toEqual([]);
  });
});

describe("a page of the list", () => {
  const group = (key: string, ...numbers: number[]) => ({ key, name: key, todos: numbers.map((n) => ({ ...worked()[0]!, id: `T-${n}` })) });
  const groups = [group("open", 1, 2, 3), group("done", 4, 5)];
  const shownOn = (page: number) => {
    const found = pageOf(groups, page, 2);
    return [found.page, ...found.groups.map(({ key, todos }) => `${key}: ${ids(todos)}`)];
  };
  test("goes on from one group to the next", () => {
    expect(shownOn(1)).toEqual([1, "open: T-1,T-2"]);
    expect(shownOn(2)).toEqual([2, "open: T-3", "done: T-4"]);
    expect(shownOn(3)).toEqual([3, "done: T-5"]);
  });
  test("is the last one when the list got shorter, and the first one when it is empty", () => {
    expect(shownOn(9)).toEqual([3, "done: T-5"]);
    expect(shownOn(0)[0]).toBe(1);
    expect(pageOf([], 4)).toEqual({ groups: [], page: 1, count: 0 });
  });
  test("is found for a to-do that is open", () => {
    expect(pageWith(groups, "T-4", 2)).toBe(2);
    expect(pageWith(groups, "T-99", 2)).toBe(1);
  });
});

test("the view without the menus keeps only the category and the search", () => {
  const filter: Filter = { ...everything, category: "Home", query: "tent", statuses: ["Done"], priorities: ["P0"], tags: ["#quick"] };
  expect(withoutMenu(filter)).toEqual({ ...everything, category: "Home", query: "tent" });
});

describe("the board", () => {
  const open: Status[] = ["To do", "In progress", "Blocked"];
  const lanes = (change?: Change) =>
    byLane(worked(change), ["Garden", "Home", "Errands"], open).map(({ name, cells }) => [
      name,
      ...cells.filter(({ todos }) => todos.length).map(({ status, todos }) => `${status}: ${ids(todos)}`),
    ]);
  test("puts each to-do in its category's lane and its status's column, and leaves empty lanes out", () => {
    expect(lanes()).toEqual([
      ["Garden", "Blocked: T-003"],
      ["Home", "To do: T-002", "In progress: T-001"],
    ]);
  });
  test("has the same columns in every lane", () => {
    for (const { cells } of byLane(worked(), ["Garden", "Home"], open))
      expect(cells.map(({ status }) => status)).toEqual(open);
  });
  test("has a column for each chosen status, and for all of them when none is chosen", () => {
    const columns = (statuses: Status[]) => byLane(worked(), ["Home"], statuses)[0]!.cells.map(({ status }) => status);
    expect(columns(["Blocked", "To do"])).toEqual(["To do", "In progress", "Blocked"]);
    expect(columns([])).toEqual([...open, "Done"]);
  });
  test("has a Done column for a to-do that was just finished", () => {
    expect(lanes(finishBlanket)).toContainEqual(["Home", "In progress: T-001", "Done: T-002"]);
  });
});

describe("which to-dos show", () => {
  test("the open ones, in the order they are given", () => {
    expect(shown()).toEqual({ open: ["T-001", "T-002", "T-003"], done: [] });
  });
  test("done ones only when they are asked for", () => {
    expect(shown({}, finishBlanket)).toEqual({ open: ["T-001", "T-003"], done: [] });
    expect(shown({ statuses: [] }, finishBlanket)).toEqual({ open: ["T-001", "T-003"], done: ["T-002"] });
  });
  test("one that was just finished stays where it was", () => {
    expect(shown({ keep: new Set(["T-002"]) }, finishBlanket).open).toEqual(["T-001", "T-002", "T-003"]);
  });
  test("by category", () => expect(shown({ category: "Garden" }).open).toEqual(["T-003"]));
  test("with any of the chosen values, in every filter that has one", () => {
    expect(shown({ tags: ["#quick", "#other"] }).open).toEqual(["T-001"]);
    expect(shown({ priorities: ["P0", "P2"] }).open).toEqual(["T-002", "T-003"]);
    expect(shown({ statuses: ["Blocked", "In progress"] }).open).toEqual(["T-001", "T-003"]);
    expect(shown({ statuses: ["Blocked"], priorities: ["P2"] }).open).toEqual([]);
  });
  test("only the done ones when Done is the only chosen status", () => {
    expect(shown({ statuses: ["Done"] }, finishBlanket)).toEqual({ open: [], done: ["T-002"] });
  });
  test.each([["blanket"], ["ORDER one"], ["t-002"], ["  online "]])("by the words %p, wherever they stand", (query) => {
    expect(shown({ query }).open).toEqual(["T-002"]);
  });
  test("by words in its details and in its external blockers", () => {
    expect(shown({ query: "shade" }).open).toEqual(["T-001"]);
    expect(shown({ query: "permit" }, (todos) => (todos[0]!.externalBlockers = [{ text: "The permit", url: "" }])).open).toEqual(["T-001"]);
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

test.each([
  ["2030-05-30", "2 days late (2030-05-30)"],
  ["2030-06-01", "Today"],
  ["2030-06-02", "Tomorrow"],
  ["2030-06-20", "Jun 20"],
  ["", ""],
])("a detail says the due date %p as %p", (due, text) => {
  expect(dueFact({ ...worked()[0]!, due }, "2030-06-01")).toBe(text);
});

test("a detail says only the date of a to-do that is done", () => {
  expect(dueFact({ ...worked(finishBlanket)[1]!, due: "2030-05-30" }, "2030-06-01")).toBe("2030-05-30");
});

describe("the filters that are on", () => {
  const on = (filter: Partial<Filter>) => activeFilters({ ...everything, ...filter });

  test("are none when the page starts, and for a category or a search", () => {
    expect(on({})).toEqual([]);
    expect(on({ statuses: [...everything.statuses].reverse() })).toEqual([]);
    expect(on({ category: "Home", query: "soil" })).toEqual([]);
  });

  test("say what they hold, in the order of the menu", () => {
    expect(on({ statuses: ["Blocked", "To do"], priorities: ["P1", "P0"], tags: ["#quick"] })).toEqual([
      { name: "Status", chosen: ["To do", "Blocked"] },
      { name: "Priority", chosen: ["P0", "P1"] },
      { name: "Tags", chosen: ["#quick"] },
    ]);
  });

  test.each([[[]], [["To do", "In progress", "Blocked", "Done"]]])("statuses %p mean any status", (statuses) => {
    expect(on({ statuses: statuses as Status[] })).toMatchObject([{ name: "Status", chosen: [] }]);
  });
});
