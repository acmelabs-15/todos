import { describe, expect, test } from "bun:test";

import { finishBlanket, ids, worked } from "../../../scripts/__tests__/fixtures/lists";
import type { ListChange } from "../../../scripts/__tests__/fixtures/lists";
import type { Status } from "../../../scripts/todo-rules";
import { activeFilters, arrange, cleared, everything, shownIn } from "../arrange";
import type { Filter, View } from "../arrange";

function shown(filter: Partial<Filter> = {}, change?: ListChange) {
  const places = ["T-001", "T-002", "T-003"].map((id) => ({ id, label: "" }));
  const { open, done } = arrange(worked(change), places, { ...everything, ...filter });
  return { open: ids(open), done: ids(done) };
}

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

test("the Status view leaves what the List view filters by status to that view", () => {
  const filter: Filter = { ...everything, statuses: ["Blocked"], priorities: ["P1"] };
  expect(shownIn("status", filter)).toEqual({ ...filter, statuses: [] });
  expect(shownIn("list", filter)).toEqual(filter);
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
