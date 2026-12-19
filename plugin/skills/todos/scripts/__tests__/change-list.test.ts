import { describe, expect, test } from "bun:test";

import { versionOf, versionsIn } from "../backups";
import { changeList } from "../change-list";
import { listDocuments, merge, readDocuments } from "../documents";
import type { Parts } from "../documents";
import type { List } from "../list";
import { checkList } from "../list-problems";
import type { Database } from "../saved";
import { entry, picnicList } from "./fixtures/lists";

const NOW = Date.parse("2025-06-01T09:30:00.000Z");
const AT = "2025-06-01T09:30:00.000Z";

/** A page's database, in which everything is at version 3. */
function databaseOf(change: (list: List) => void = () => {}): Database {
  const list = picnicList();
  change(list);
  const documents = Object.entries(listDocuments(list)).map(([path, data]) => ({
    id: path.split("/")[1]!,
    data,
    version: 3,
  }));
  return { documents, backups: [] };
}

/** What the database holds after the writes, by path, as `db_write_files` does them. */
function after({ documents }: Database, changes: unknown) {
  const prepared = changeList({ documents, backups: [] }, changes, NOW);
  const held = new Map(
    documents.map(({ id, data }) => [id === "list" ? "meta/list" : `todos/${id}`, data]),
  );
  for (const { op, path, data } of prepared.writes) {
    held.set(path, op === "set" ? data : merge(held.get(path)!, data));
  }
  const ofList = [...held].filter(([path]) => !path.startsWith("backups/"));
  const checked = checkList(
    readDocuments(ofList.map(([path, data]) => ({ id: path.split("/")[1]!, data }))),
    NOW,
  );
  return { ...prepared, ...checked, held };
}

const todoAfter = (changes: unknown, id: string, change?: (list: List) => void) => {
  const { list, problems } = after(databaseOf(change), changes);
  expect(problems).toEqual([]);
  return list.todos.find((todo) => todo.id === id)!;
};

const refuses = (changes: unknown, why: string, change?: (list: List) => void) =>
  expect(() => after(databaseOf(change), changes)).toThrow(why);

describe("a change", () => {
  test("is one update with the version that was read, the old and the new value, and the time", () => {
    const { writes } = after(databaseOf(), { "T-001": { priority: "P0" } });
    expect(writes[0]).toEqual({
      op: "update",
      path: "todos/T-001",
      ifVersion: 3,
      data: {
        priority: "P0",
        history: { [AT]: { by: "Claude", changed: { "T-001": { priority: ["P1", "P0"] } } } },
      },
    });
  });

  test("comes with a backup of the to-do as it is afterwards", () => {
    const { writes, held } = after(databaseOf(), { "T-001": { priority: "P0" } });
    expect(writes.map(({ path }) => path)).toEqual(["todos/T-001", "backups/T-001"]);
    expect(versionsIn(writes[1]!.data)).toEqual([held.get("todos/T-001") as Parts]);
    expect(writes[1]).not.toHaveProperty("ifVersion");
  });

  test("keeps the older versions of the backup, and names its version", () => {
    const database = databaseOf();
    const [todo, backup] = changeList(database, { "T-001": { priority: "P0" } }, NOW).writes;
    const held = database.documents.find(({ id }) => id === "T-001")!;
    held.data = merge(held.data, todo!.data);
    database.backups = [{ id: "T-001", data: backup!.data, version: 8 }];
    const { ifVersion, data } = changeList(database, { "T-001": { due: "" } }, NOW + 1000)
      .writes[1]!;
    expect(ifVersion).toBe(8);
    expect(versionsIn(data)).toHaveLength(2);
  });

  test("of several to-dos says with each other one where it started", () => {
    const { list, problems } = after(databaseOf(), {
      "T-002.1": { done: true },
      "T-003": { started: true },
    });
    expect(problems).toEqual([]);
    expect(list.todos[1]!.history[0]).toMatchObject({ at: AT, because: "" });
    expect(list.todos[2]!.history[0]).toMatchObject({ at: AT, because: "T-002" });
  });

  test("can be several actions, each with an entry of its own", () => {
    const todo = todoAfter(
      [{ "T-002.1": { done: true } }, { "T-002": { priority: "P3" } }],
      "T-002",
    );
    expect(todo.history.slice(0, 2).map(({ changed }) => changed)).toEqual([
      { "T-002": { priority: ["P2", "P3"] } },
      { "T-002.1": { done: [false, true] } },
    ]);
  });

  test("stands after an entry that is a little ahead of the clock", () => {
    const later = "2025-06-01T11:00:00.000Z";
    const todo = todoAfter({ "T-002": { priority: "P3" } }, "T-002", ({ todos }) => {
      todos[1]!.history.unshift(entry(later, { "T-002": { started: [true, false] } }));
    });
    expect(todo.history[0]!.at).toBe("2025-06-01T11:00:00.001Z");
  });

  test("names another agent", () =>
    expect(todoAfter({ by: "Codex", "T-001": { due: "" } }, "T-001").history[0]!.by).toBe("Codex"));

  test("of the list itself goes to its own document", () => {
    const { writes, list } = after(databaseOf(), {
      list: { tags: ["#quick", "#this-week", "#outside"] },
      "T-003": { tags: ["#outside"] },
    });
    expect(writes.map(({ path }) => path)).toEqual([
      "meta/list",
      "backups/list",
      "todos/T-003",
      "backups/T-003",
    ]);
    expect(list.todos[2]!.history[0]!.because).toBe("list");
  });
});

describe("a to-do that is called done", () => {
  test("completes every step that is open", () => {
    const todo = todoAfter({ "T-002": { done: true } }, "T-002");
    expect(todo.steps.every(({ done }) => done)).toBe(true);
    expect(todo.history[0]!.changed).toEqual({ "T-002.1": { done: [false, true] } });
  });
  test("is refused while something blocks it, with the name of that", () =>
    refuses({ "T-003": { done: true } }, "T-002 “Buy a blanket” is open"));
  test("is taken together with what blocks it", () => {
    const todo = todoAfter([{ "T-002": { done: true } }, { "T-003": { done: true } }], "T-003");
    expect(todo.steps.every(({ done }) => done)).toBe(true);
  });
  test("is taken when it is dropped, and says why first", () => {
    const todo = todoAfter({ "T-001": { dropped: "It rains all summer." } }, "T-001");
    expect(todo.steps.every(({ done }) => done)).toBe(true);
    expect(todo.details).toBe(
      "Dropped on 2025-06-01: It rains all summer.\n\nSomewhere with shade.",
    );
  });
  test("can't be opened again as a whole, because only the person knows which steps", () =>
    refuses({ "T-002": { done: false } }, "name the ones that start over"));
});

describe("something new", () => {
  test("is a to-do with the next ID, whose entry names only its title", () => {
    const { writes, list, problems } = after(databaseOf(), {
      "T-004": {
        title: "Buy ice",
        category: "Home",
        priority: "P2",
        steps: [{ text: "Find a bag" }, { text: "Go" }],
      },
    });
    expect(problems).toEqual([]);
    expect(writes[0]).toMatchObject({ op: "set", path: "todos/T-004" });
    expect(writes[0]).not.toHaveProperty("ifVersion");
    expect(list.todos[3]!.steps.map(({ id }) => id)).toEqual(["T-004.1", "T-004.2"]);
    expect(list.todos[3]!.history).toMatchObject([
      { at: AT, by: "Claude", changed: { "T-004": { title: ["", "Buy ice"] } } },
    ]);
  });
  test("can block something in the same action", () =>
    expect(
      todoAfter(
        {
          "T-004": { title: "Buy ice", category: "Home", priority: "P2" },
          "T-001": { blockedBy: ["T-004"] },
        },
        "T-001",
      ).history[0],
    ).toMatchObject({ because: "T-004" }));
  test("is a step that comes last, or where it is told to", () => {
    const todo = todoAfter(
      { "T-002.3": { text: "Wash it" }, "T-002.4": { text: "Choose a color", order: 0.5 } },
      "T-002",
    );
    expect(todo.steps.map(({ id }) => id)).toEqual(["T-002.4", "T-002.1", "T-002.2", "T-002.3"]);
  });
  test("opens a done to-do without steps again, because its action is a step now", () => {
    const todo = todoAfter(
      { "T-002.1": { text: "Order it", done: true }, "T-002.2": { text: "Wash it" } },
      "T-002",
      ({ todos }) => Object.assign(todos[1]!, { steps: [], done: true }),
    );
    expect(todo.done).toBe(false);
    expect(todo.history[0]!.changed["T-002"]).toEqual({ done: [true, false] });
  });
  test("never takes the ID of a to-do that is gone and still has a backup", () => {
    const { documents } = databaseOf();
    const held = {
      documents: documents.filter(({ id }) => id !== "T-003"),
      backups: documents.map(({ id, data }) => ({ id, data: versionOf(data) })),
    };
    const add = (id: string) =>
      changeList(held, { [id]: { title: "Buy ice", category: "Home", priority: "P2" } }, NOW);
    expect(() => add("T-003")).toThrow("a new to-do is T-004");
    expect(add("T-004").changed).toMatchObject([{ id: "T-004" }]);
  });
  test("is refused under an ID that was skipped", () => {
    refuses({ "T-009": { title: "Buy ice" } }, "a new to-do is T-004");
    refuses({ "T-002.9": { text: "Wash it" } }, "a new step is T-002.3");
  });
});

describe("a revert", () => {
  const COMPLETED = "2025-05-02T09:30:00Z";
  test("gives the old values back and names the entry", () => {
    const todo = todoAfter({ revert: "T-001", at: COMPLETED }, "T-001");
    expect(todo.steps[0]!.done).toBe(false);
    expect(todo.history[0]).toMatchObject({
      reverts: COMPLETED,
      changed: { "T-001.1": { done: [true, false] } },
    });
  });
  test("works for the list itself", () => {
    const { list, problems } = after(
      databaseOf((all) => {
        all.history = [entry(COMPLETED, { list: { title: ["Spring plans", "Summer plans"] } })];
      }),
      { revert: "list", at: COMPLETED },
    );
    expect(problems).toEqual([]);
    expect(list.title).toBe("Spring plans");
  });
  test("gives a category and a tag their old names back, in the list and in its to-dos", () => {
    const renamed = {
      list: { categories: ["House", "Garden"], tags: ["#fast", "#this-week"] },
      "T-001": { category: "House", tags: ["#fast", "#this-week"] },
      "T-002": { category: "House" },
    };
    const { list, problems, stays } = after(databaseOf(), [renamed, { revert: "list", at: AT }]);
    expect({ problems, stays }).toEqual({ problems: [], stays: [] });
    expect(list).toMatchObject({
      categories: ["Home", "Garden"],
      tags: ["#quick", "#this-week"],
      todos: [
        { category: "Home", tags: ["#quick", "#this-week"] },
        { category: "Home" },
        { category: "Garden" },
      ],
    });
  });
  test("says what stays, and why", () =>
    refuses({ revert: "T-001", at: COMPLETED }, '"why":"changed later"', ({ todos }) => {
      todos[0]!.steps[0]!.done = false;
      todos[0]!.history.unshift(
        entry("2025-05-03T09:30:00Z", { "T-001.1": { done: [true, false] } }),
      );
    }));
  test("is refused together with other changes, which would be left out without a word", () =>
    refuses(
      { revert: "T-001", at: COMPLETED, "T-002": { priority: "P0" } },
      "a revert is an action of its own",
    ));
  test("is refused when there is no such entry", () =>
    refuses({ revert: "T-001", at: "2025-05-09T00:00:00Z" }, "T-001 has no entry at"));
});

test("says what to check after it opened a to-do again", () => {
  const { toCheck } = after(
    databaseOf(({ todos }) => {
      todos[1]!.steps[0]!.done = true;
    }),
    { "T-002.1": { done: false } },
  );
  expect(toCheck).toEqual({ "T-002": ["T-001", "T-003"] });
});

describe("what would break the list is refused, and nothing is prepared", () => {
  test.each([
    [{ "T-001": { category: "Work" } }, "category is Work; this list has Home, Garden"],
    [{ "T-001": { priority: "High" } }, 'priority of T-001 can\'t be "High"'],
    [{ "T-001": { colour: "red" } }, "colour is not a fact of T-001; it has title"],
    [{ "T-002": { blockedBy: ["T-001"] } }, "blockers go in a circle"],
    [{ "T-002": { blockedBy: ["T-044"] } }, "blocked by T-044, which is not in the list"],
    [{ "T-001": "P0" }, "T-001 needs its new values"],
    [{ "T-001": { priority: "P1" } }, "nothing changes"],
    ["T-001", "an action is an object"],
  ])("%j", (changes, why) => refuses(changes, why));
});

describe("a list that is damaged", () => {
  const damage = ({ todos }: List) => {
    todos[0]!.category = "Work";
  };
  test("can still be changed elsewhere", () => {
    const { writes } = after(databaseOf(damage), { "T-002": { priority: "P3" } });
    expect(writes.map(({ path }) => path)).toEqual(["todos/T-002", "backups/T-002"]);
  });
  test("is not changed where it is damaged, because that would have no backup", () =>
    refuses({ "T-001": { due: "" } }, "This is damaged already", damage));
  test("is repaired by a change that puts it right", () =>
    expect(todoAfter({ "T-001": { category: "Home" } }, "T-001", damage).category).toBe("Home"));
});
