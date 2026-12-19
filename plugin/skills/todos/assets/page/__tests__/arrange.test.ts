import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import type { Status } from "../../../scripts/todo-rules";
import {
  arrange,
  byLane,
  cardGroups,
  cleared,
  columnsOf,
  activeFilters,
  dueOf,
  everything,
  latest,
  related,
  shownIn,
} from "../arrange";
import type { Due, Filter, View } from "../arrange";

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
  const { open, done } = arrange(worked(change), ["T-001", "T-002", "T-003"], {
    ...everything,
    ...filter,
  });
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
    sort: "priority" | "due" | "title",
    filter: Partial<Filter> = {},
    change?: Change,
  ) =>
    cardGroups(
      arrange(worked(change), ["T-002", "T-001", "T-003"], { ...everything, ...filter }),
      sort,
      filter.category ?? "",
    ).map(({ name, todos }) => [name, ...ids(todos)]);
  const titles: Change = (todos) => {
    for (const [index, title] of ["Wash 10 cups", "Wash 9 cups", "Air the tent"].entries()) {
      todos[index]!.title = title;
    }
  };
  test("keeps the order it is given, by priority, under one heading", () => {
    expect(groups("priority")).toEqual([["3 to do, by priority", "T-002", "T-001", "T-003"]]);
    expect(groups("priority", { category: "Home" })).toEqual([
      ["2 to do in Home, by priority", "T-002", "T-001"],
    ]);
  });
  test("sorts by title the way a person does, with 9 before 10", () => {
    expect(groups("title", {}, titles)).toEqual([["3 to do, by title", "T-003", "T-002", "T-001"]]);
  });
  test("sorts by due date in one list, with the ones that have none at the end", () => {
    const dates: Change = (todos) => {
      for (const [index, due] of ["2030-07-01", "", "2030-05-30"].entries()) {
        todos[index]!.due = due;
      }
    };
    expect(groups("due", {}, dates)).toEqual([["3 to do, by due date", "T-003", "T-001", "T-002"]]);
  });
  test("puts what is done at the end, and leaves empty groups out", () => {
    expect(groups("due", { statuses: [] }, finishBlanket)).toEqual([
      ["2 to do, by due date", "T-001", "T-003"],
      ["1 done", "T-002"],
    ]);
    expect(groups("title", { query: "zzz" })).toEqual([]);
  });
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
  const lanes = (change?: Change, columns?: Status[]) =>
    byLane(
      worked(change),
      ["Garden", "Home", "Errands"],
      columnsOf({ ...everything, ...(columns && { columns }) }),
    ).map(({ name, cells }) => [
      name,
      ...cells
        .filter(({ todos }) => todos.length)
        .map(({ status, todos }) => `${status}: ${ids(todos)}`),
    ]);
  test("puts each to-do in its category's lane and its status's column, and leaves empty lanes out", () => {
    expect(lanes()).toEqual([
      ["Garden", "Blocked: T-003"],
      ["Home", "To do: T-002", "In progress: T-001"],
    ]);
    expect(lanes(finishBlanket)).toContainEqual(["Home", "In progress: T-001", "Done: T-002"]);
  });
  test("has a column for every status in every lane, because a card can go there", () => {
    for (const { cells } of byLane(worked(), ["Garden", "Home"], columnsOf(everything))) {
      expect(cells.map(({ status }) => status)).toEqual([
        "To do",
        "In progress",
        "Blocked",
        "Done",
      ]);
    }
  });
  test("hides the columns of the other statuses, and a lane with nothing in the ones that are left", () => {
    expect(lanes(finishBlanket, ["Done", "In progress"])).toEqual([
      ["Home", "In progress: T-001", "Done: T-002"],
    ]);
    expect(lanes(finishBlanket, ["Done"])).toEqual([["Home", "Done: T-002"]]);
  });
  test("has its columns in the order of the statuses, and all of them when none is chosen", () => {
    expect(columnsOf({ ...everything, columns: ["Done", "To do"] })).toEqual(["To do", "Done"]);
    expect(columnsOf({ ...everything, columns: [] })).toEqual(columnsOf(everything));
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
    expect(shown({ statuses: ["Blocked", "In progress"] }).open).toEqual(["T-001", "T-003"]);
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

  test("are the view's own: List starts without Done, and Status with a column for each", () => {
    expect(on({ columns: ["To do"] })).toEqual([]);
    expect(on({ statuses: ["To do"] }, "status")).toEqual([]);
    expect(on({ columns: ["Blocked", "To do"] }, "status")).toEqual([
      { name: "Status", chosen: ["To do", "Blocked"] },
    ]);
    expect(on({ priorities: ["P1"], statuses: ["Done"] }, "deps")).toEqual([]);
  });

  test("are gone in one view after it was cleared, and stay in the other", () => {
    const filter: Filter = {
      ...everything,
      statuses: ["Done"],
      columns: ["Done"],
      tags: ["#quick"],
    };
    expect(cleared(filter, "list")).toEqual({ ...everything, columns: ["Done"] });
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
