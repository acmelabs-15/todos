import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import type { Status } from "../../../scripts/todo-rules";
import { arrange, cleared, activeFilters, everything, shownIn } from "../arrange";
import type { Filter, View } from "../arrange";
import { related } from "../blockers";
import { dueOf } from "../dates";
import type { Due } from "../dates";
import { byLane, latest } from "../lanes";
import type { Grouping } from "../lanes";
import { cardGroups, placesOf, sortSays, withNew } from "../sorts";
import type { Sort } from "../sorts";

const ids = (todos: { id: string }[]) => todos.map((todo) => todo.id);
type Change = (todos: List["todos"]) => void;
function worked(change: Change = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}
const finishBlanket: Change = (todos) => {
  todos[1]!.steps[0]!.done = true;
};

function shown(filter: Partial<Filter> = {}, change?: Change) {
  const places = ["T-001", "T-002", "T-003"].map((id) => ({ id, label: "" }));
  const { open, done } = arrange(worked(change), places, { ...everything, ...filter });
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
    const own: Change = (todos) => {
      todos[0]!.steps[2]!.blockedBy = ["T-001.2"];
    };
    expect(related(worked(own), "T-001")).toEqual({ blockedBy: [], blocks: [] });
  });
});

describe("the list", () => {
  const groups = (
    by: Sort["by"],
    filter: Partial<Filter> = {},
    change?: Change,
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
    (...due: string[]): Change =>
    (todos) => {
      for (const [index, todo] of todos.entries()) {
        todo.due = due[index]!;
      }
    };
  const titles =
    (...all: string[]): Change =>
    (todos) => {
      for (const [index, todo] of todos.entries()) {
        todo.title = all[index]!;
      }
    };

  test("stands under the priorities, and a blocker under the one of what it holds up", () => {
    // The blanket is only P2, but the P0 tomatoes wait for it.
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
    const apart: Change = (todos) => {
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
    const down = (by: Sort["by"], filter: Partial<Filter> = {}, change?: Change) =>
      groups(by, filter, change, "descending");
    // A blocker still stands before what waits for it.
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
  const apart: Change = (todos) => {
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

test("the Deps view has no menu, so only the category and the search count there", () => {
  const filter: Filter = {
    ...everything,
    category: "Home",
    query: "tent",
    statuses: ["Done"],
    priorities: ["P0"],
    tags: ["#quick"],
  };
  expect(shownIn("deps", filter)).toEqual({ ...everything, category: "Home", query: "tent" });
});

describe("the board", () => {
  const list = { categories: ["Garden", "Home", "Errands"], today: "2030-05-30" };
  const lanes = (change?: Change, grouping: Grouping = "category") =>
    byLane(worked(change), grouping, list).map(({ name, cells }) => [
      name,
      ...cells
        .filter(({ todos }) => todos.length)
        .map(({ status, todos }) => `${status}: ${ids(todos)}`),
    ]);
  test("puts each to-do in its category's lane and its status's column, and leaves empty lanes out", () => {
    expect(lanes()).toEqual([
      ["Garden", "Blocked: T-003"],
      ["Home", "In progress: T-002", "Blocked: T-001"],
    ]);
    expect(lanes(finishBlanket)).toContainEqual(["Home", "In progress: T-001", "Done: T-002"]);
  });
  test("has a column for every status in every lane, because a card can go there", () => {
    for (const { cells } of byLane(worked(), "category", list)) {
      expect(cells.map(({ status }) => status)).toEqual([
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
    const dates: Change = (todos) => {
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
    const lost: Change = (todos) => {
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
  test("leaves what the List view filters by status to that view", () => {
    const filter: Filter = { ...everything, statuses: ["Blocked"], priorities: ["P1"] };
    expect(shownIn("status", filter)).toEqual({ ...filter, statuses: [] });
    expect(shownIn("list", filter)).toEqual(filter);
  });
  test("shows what changed last, when there is too much of it", () => {
    const todos = worked();
    expect(ids(latest(todos, 1))).toEqual(["T-001"]);
    expect(latest(todos, 9)).toHaveLength(3);
  });
});

describe("which to-dos show", () => {
  test("the open ones, in the order they are given", () => {
    expect(shown()).toEqual({ open: ["T-001", "T-002", "T-003"], done: [] });
  });
  test("done ones only when they are asked for", () => {
    expect(shown({}, finishBlanket)).toEqual({ open: ["T-001", "T-003"], done: [] });
    expect(shown({ statuses: [] }, finishBlanket)).toEqual({
      open: ["T-001", "T-003"],
      done: ["T-002"],
    });
  });
  test("one that was just finished stays where it was", () => {
    expect(shown({ keep: new Set(["T-002"]) }, finishBlanket).open).toEqual([
      "T-001",
      "T-002",
      "T-003",
    ]);
  });
  test("by category", () => expect(shown({ category: "Garden" }).open).toEqual(["T-003"]));
  test("with any of the chosen values, in every filter that has one", () => {
    expect(shown({ tags: ["#quick", "#other"] }).open).toEqual(["T-001"]);
    expect(shown({ priorities: ["P0", "P2"] }).open).toEqual(["T-002", "T-003"]);
    expect(shown({ statuses: ["Blocked", "To do"] }).open).toEqual(["T-001", "T-003"]);
    expect(shown({ statuses: ["Blocked"], priorities: ["P2"] }).open).toEqual([]);
  });
  test("only the done ones when Done is the only chosen status", () => {
    expect(shown({ statuses: ["Done"] }, finishBlanket)).toEqual({ open: [], done: ["T-002"] });
  });
  test.each([["blanket"], ["ORDER one"], ["t-002"], ["  online "]])(
    "by the words %p, wherever they stand",
    (query) => {
      expect(shown({ query }).open).toEqual(["T-002"]);
    },
  );
  test("by words in its details and in its links", () => {
    expect(shown({ query: "shade" }).open).toEqual(["T-001"]);
    expect(
      shown(
        { query: "permit" },
        (todos) => (todos[0]!.links = [{ text: "The permit", url: "https://example.com" }]),
      ).open,
    ).toEqual(["T-001"]);
  });
});

describe("a due date in words", () => {
  const today = "2030-06-01";
  test.each([
    ["2030-05-30", "2 days late (Thu, May 30)", "2 days late", "urgent"],
    ["2030-05-31", "1 day late (Fri, May 31)", "1 day late", "urgent"],
    ["2030-06-01", "Today (Sat, Jun 1)", "Due today", "urgent"],
    ["2030-06-02", "Tomorrow (Sun, Jun 2)", "Due tomorrow", "close"],
    ["2030-06-04", "In 3 days (Tue, Jun 4)", "Due in 3 days", "close"],
    ["2030-06-05", "Wed, Jun 5", "Due Wed, Jun 5", "later"],
    ["2031-01-04", "Sat, Jan 4, 2031", "Due Sat, Jan 4, 2031", "later"],
  ])("%s is %p", (due, text, short, level) =>
    expect(dueOf({ due, status: "To do" }, today)).toEqual({ text, short, level } as Due),
  );
  test("is only the date of a to-do that is done, also a late one", () =>
    expect(dueOf({ due: "2030-05-30", status: "Done" }, today)).toEqual({
      text: "Thu, May 30",
      short: "Due Thu, May 30",
      level: "later",
    }));
  test("is nothing without a date", () =>
    expect(dueOf({ due: "", status: "To do" }, today)).toBeUndefined());
});

describe("the filters that are on", () => {
  const on = (filter: Partial<Filter>, view: View = "list") =>
    activeFilters({ ...everything, ...filter }, view);

  test("are only the ones that the view has: Status has a column for each status, and Deps no menu", () => {
    const filter: Partial<Filter> = { priorities: ["P1"], statuses: ["Done"] };
    expect(on(filter, "status")).toEqual([{ name: "Priority", chosen: ["P1"] }]);
    expect(on(filter, "deps")).toEqual([]);
  });

  test("are gone after a view was cleared, but for the ones that it doesn't have", () => {
    const filter: Filter = { ...everything, statuses: ["Done"], tags: ["#quick"] };
    expect(cleared(filter, "list")).toEqual(everything);
    expect(cleared(filter, "status")).toEqual({ ...everything, statuses: ["Done"] });
    expect(cleared({ ...filter, category: "Home", query: "tent" }, "deps")).toEqual(filter);
  });

  test("are none when the page starts, and for a category or a search", () => {
    expect(on({})).toEqual([]);
    expect(on({ statuses: everything.statuses.toReversed() })).toEqual([]);
    expect(on({ category: "Home", query: "soil" })).toEqual([]);
  });

  test("say what they hold, in the order of the menu", () => {
    expect(
      on({ statuses: ["Blocked", "To do"], priorities: ["P1", "P0"], tags: ["#quick"] }),
    ).toEqual([
      { name: "Status", chosen: ["To do", "Blocked"] },
      { name: "Priority", chosen: ["P0", "P1"] },
      { name: "Tags", chosen: ["#quick"] },
    ]);
  });

  test.each([[[]], [["To do", "In progress", "Blocked", "Done"]]])(
    "statuses %p mean any status",
    (statuses) => {
      expect(on({ statuses: statuses as Status[] })).toMatchObject([
        { name: "Status", chosen: [] },
      ]);
    },
  );
});
