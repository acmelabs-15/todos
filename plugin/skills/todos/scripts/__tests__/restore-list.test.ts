import { describe, expect, test } from "bun:test";

import { versionOf } from "../backups";
import { changeList } from "../change-list";
import { listDocuments, merge } from "../documents";
import type { Parts } from "../documents";
import { restoreList } from "../restore-list";
import type { Database } from "../saved";
import { picnicList } from "./fixtures/lists";

const NOW = Date.parse("2025-06-01T09:30:00.000Z");

/** A page's database with a backup of everything in it. */
function database(): Database {
  const documents = Object.entries(listDocuments(picnicList())).map(([path, data]) => ({
    id: path.split("/")[1]!,
    data,
    version: 3,
  }));
  return {
    documents,
    backups: documents.map(({ id, data }) => ({
      id,
      data: structuredClone(versionOf(data)),
      version: 1,
    })),
  };
}

/** Does the writes, as the database would. */
function write({ documents, backups }: Database, writes: ReturnType<typeof changeList>["writes"]) {
  for (const { op, path, data } of writes) {
    const [collection, id] = path.split("/") as [string, string];
    const all = collection === "backups" ? backups : documents;
    const old = all.find((each) => each.id === id);
    const whole = op === "set" ? data : merge(old!.data, data);
    if (old) {
      old.data = whole;
    } else {
      all.push({ id, data: whole, version: 1 });
    }
  }
}

const dataOf = ({ documents }: Database, id: string) =>
  documents.find((each) => each.id === id)?.data as Parts;

const picnicDocument = (id: string) => dataOf(database(), id);

test("a right list needs nothing", () =>
  expect(restoreList(database(), [], NOW)).toEqual({ restored: [], cant: [], writes: [] }));

describe("what comes back", () => {
  test.each([
    ["was overwritten", { title: "Oops" }],
    ["has a value that can't be", { ...dataOf(database(), "T-002"), priority: "High" }],
    ["lost its steps", { ...dataOf(database(), "T-002"), steps: "none" }],
  ])("is a to-do that %s, with its last change", (_, ruined) => {
    const held = database();
    write(held, changeList(held, { "T-002": { priority: "P3" } }, NOW).writes);
    const right = structuredClone(dataOf(held, "T-002"));
    held.documents.find(({ id }) => id === "T-002")!.data = ruined;
    const { restored, cant, writes } = restoreList(held, [], NOW);
    expect(restored).toMatchObject([
      { id: "T-002", title: "Buy a blanket", asOf: "2025-06-01T09:30:00.000Z" },
    ]);
    expect(cant).toEqual([]);
    expect(writes).toEqual([{ op: "set", path: "todos/T-002", ifVersion: 3, data: right }]);
  });

  test("is a to-do that is gone, and not the ones that wait for it", () => {
    const held = database();
    const right = dataOf(held, "T-002");
    held.documents = held.documents.filter(({ id }) => id !== "T-002");
    expect(restoreList(held, [], NOW).writes).toEqual([
      { op: "set", path: "todos/T-002", data: right },
    ]);
  });

  test("is every to-do that is gone, also one that waits for another", () => {
    const held = database();
    const right = held.documents.filter(({ id }) => id !== "list");
    held.documents = held.documents.filter(({ id }) => id === "list");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    expect(writes).toEqual(right.map(({ id, data }) => ({ op: "set", path: `todos/${id}`, data })));
  });

  test("is a to-do that is gone and waits for a step that a damaged one lost", () => {
    const held = database();
    write(held, changeList(held, { "T-002": { blockedBy: ["T-001.2"] } }, NOW).writes);
    held.documents = held.documents.filter(({ id }) => id !== "T-002");
    dataOf(held, "T-001").steps = "none";
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    // Its newest version, and not an older one from before it waited for that step.
    expect(writes).toMatchObject([
      { path: "todos/T-001" },
      { path: "todos/T-002", data: { blockedBy: ["T-001.2"] } },
    ]);
  });

  test("is the list itself", () => {
    const held = database();
    const right = dataOf(held, "list");
    held.documents = held.documents.filter(({ id }) => id !== "list");
    expect(restoreList(held, [], NOW).writes).toEqual([
      { op: "set", path: "meta/list", data: right },
    ]);
  });

  test.each(["categories", "tags"])("is the list that lost its %s, and no to-do", (part) => {
    const held = database();
    const right = structuredClone(dataOf(held, "list"));
    dataOf(held, "list")[part] = [];
    const { restored, cant, writes } = restoreList(held, [], NOW);
    expect(restored).toMatchObject([{ id: "list", title: "Summer plans" }]);
    expect(cant).toEqual([]);
    expect(writes).toEqual([{ op: "set", path: "meta/list", ifVersion: 3, data: right }]);
  });

  test("is the to-do with a category that the list never had, and not the list", () => {
    const held = database();
    const { writes } = changeList(held, { list: { title: "Autumn plans" } }, NOW);
    // This change of the list came without its backup, as one by hand does.
    write(
      held,
      writes.filter(({ path }) => path === "meta/list"),
    );
    dataOf(held, "T-002").category = "Work";
    expect(restoreList(held, [], NOW).writes).toMatchObject([{ path: "todos/T-002" }]);
  });

  test("is the version before, when the person asks for a to-do by name", () => {
    const held = database();
    const right = structuredClone(dataOf(held, "T-002"));
    write(held, changeList(held, { "T-002": { priority: "P3" } }, NOW).writes);
    const { restored, writes } = restoreList(held, ["T-002"], NOW);
    expect(restored[0]!.lost).toMatchObject([{ by: "Claude" }]);
    write(held, writes);
    expect(dataOf(held, "T-002")).toEqual(right);
    // It is now the newest one that the backup has, so a later damage brings back the same.
    held.documents.find(({ id }) => id === "T-002")!.data = {};
    write(held, restoreList(held, [], NOW).writes);
    expect(dataOf(held, "T-002")).toEqual(right);
  });
});

test("names each action that only the damaged to-do has", () => {
  const held = database();
  const at = "2025-05-20T10:00:00Z";
  const todo = held.documents.find(({ id }) => id === "T-002")!;
  todo.data = merge(todo.data, {
    priority: "High",
    history: { [at]: { by: "person", changed: { "T-002": { due: ["", "2025-07-01"] } } } },
  });
  expect(restoreList(held, [], NOW).restored[0]!.lost).toEqual([
    { at, by: "person", changed: { "T-002": { due: ["", "2025-07-01"] } } },
  ]);
});

test("names each value that goes back and that no action explains, with what it was and what it gets", () => {
  const held = database();
  const at = "2025-05-20T10:00:00Z";
  const todo = held.documents.find(({ id }) => id === "T-001")!;
  // Somebody changed the due date and opened a step without an entry, and the priority with one.
  // Two steps are new: one without an entry, and one whose entry names only its words, as entries do.
  todo.data = merge(todo.data, {
    due: "2030-07-01",
    priority: "P0",
    steps: {
      "T-001.1": { done: false },
      "T-001.4": { text: "Bring a ball", done: false, order: 4 },
      "T-001.5": { text: "Pump it up", done: false, order: 1.5, blockedBy: ["T-003"] },
    },
    history: {
      [at]: {
        by: "person",
        changed: { "T-001": { priority: ["P1", "P0"] }, "T-001.5": { text: ["", "Pump it up"] } },
      },
    },
  });
  const { lost, replaced } = restoreList(held, [], NOW).restored[0]!;
  expect(lost).toMatchObject([{ at }]);
  expect(replaced).toEqual({
    "T-001": { due: ["2030-07-01", "2030-06-01"] },
    "T-001.1": { done: [false, true] },
    "T-001.4": { text: ["Bring a ball", ""], order: [4, ""] },
    "T-001.5": { order: [1.5, ""], blockedBy: [["T-003"], ""] },
  });
});

test("refuses to look without any backup, because nothing would look wrong", () => {
  const held = database();
  held.backups = [];
  expect(() => restoreList(held, [], NOW)).toThrow("no file has a backup");
});

describe("when a blocker can't come back", () => {
  /** T-003 waits for T-002, which is gone with its backup. T-003 has an older version from before that. */
  function withoutBlocker() {
    const held = database();
    write(held, changeList(held, { "T-003": { blockedBy: [] } }, NOW).writes);
    write(held, changeList(held, { "T-003": { blockedBy: ["T-002"] } }, NOW).writes);
    // T-001 waits for T-002 too, and is not what this is about.
    const isLeft = ({ id }: { id: string }) => id !== "T-001" && id !== "T-002";
    held.documents = held.documents.filter(isLeft);
    held.backups = held.backups.filter(isLeft);
    return held;
  }
  const why = [{ id: "T-003", problems: [expect.stringContaining("T-002")] }];

  test("what waits for it stays as it is, and is named", () => {
    const { cant, restored, writes } = restoreList(withoutBlocker(), [], NOW);
    expect(cant).toMatchObject(why);
    expect(restored).toEqual([]);
    expect(writes).toEqual([]);
  });

  test("what waits for it and is gone comes back in its newest version, and is named", () => {
    const held = withoutBlocker();
    const right = dataOf(held, "T-003");
    held.documents = held.documents.filter(({ id }) => id !== "T-003");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toMatchObject(why);
    expect(writes).toEqual([{ op: "set", path: "todos/T-003", data: right }]);
  });

  test("a blocker that never was goes away with the newest version", () => {
    const held = database();
    dataOf(held, "T-003").blockedBy = ["T-099"];
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    expect(writes).toMatchObject([{ path: "todos/T-003", data: { blockedBy: ["T-002"] } }]);
  });
});

test("says what it can't bring back", () => {
  const held = database();
  held.backups = held.backups.filter(({ id }) => id !== "T-002");
  held.documents.find(({ id }) => id === "T-002")!.data.priority = "High";
  expect(restoreList(held, [], NOW)).toMatchObject({
    restored: [],
    cant: [
      { id: "T-002", title: "Buy a blanket", problems: ["priority is High; use P0, P1, P2, P3"] },
    ],
    writes: [],
  });
  expect(restoreList(held, ["T-001"], NOW).cant[0]!.problems).toEqual([
    "there is no earlier version of it",
  ]);
  // One that is gone has nothing of its own any more, so its name and its problems come from the backup.
  held.documents = held.documents.filter(({ id }) => id !== "T-003");
  Object.assign(held.backups.find(({ id }) => id === "T-003")!.data, {
    versions: { "1": [{ ...picnicDocument("T-003"), priority: "Low" }] },
  });
  expect(restoreList(held, [], NOW).cant).toMatchObject([
    { id: "T-003", title: "Water the tomatoes", problems: [expect.stringContaining("Low")] },
    { id: "T-002" },
  ]);
});

describe("a version is judged by itself", () => {
  const actOn = (held: Database, what: unknown) => write(held, changeList(held, what, NOW).writes);
  const without = (all: Database["documents"], ...ids: string[]) =>
    all.filter(({ id }) => !ids.includes(id));
  const idsOf = (all: { id: string }[]) => all.map(({ id }) => id);

  test("a list that lost a category comes back, also when every to-do in it was overwritten", () => {
    const held = database();
    actOn(held, { "T-002": { category: "Garden" } });
    const right = structuredClone(held.documents);
    dataOf(held, "list").categories = ["Home"];
    for (const id of ["T-002", "T-003"]) {
      held.documents.find((each) => each.id === id)!.data = { title: "Oops" };
    }
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    write(held, writes);
    expect(held.documents).toEqual(right);
  });

  test("what newer versions had is named as lost, when only an older one is right", () => {
    const held = database();
    actOn(held, { "T-002": { priority: "P3" } });
    const { versions } = held.backups.find(({ id }) => id === "T-002")!.data as {
      versions: Record<string, [Parts]>;
    };
    const newest = Object.values(versions).find(([{ priority }]) => priority === "P3")!;
    newest[0].title = 7;
    held.documents = without(held.documents, "T-002");
    const { restored } = restoreList(held, [], NOW);
    expect(restored).toMatchObject([
      { id: "T-002", lost: [{ changed: { "T-002": { priority: ["P2", "P3"] } } }] },
    ]);
  });

  test("an entry because of a to-do that can't come back costs nothing", () => {
    const held = database();
    actOn(held, { "T-002": { priority: "P3" }, "T-003": { priority: "P1" } });
    const right = structuredClone(dataOf(held, "T-003"));
    dataOf(held, "T-003").title = 7;
    held.documents = without(held.documents, "T-002");
    held.backups = without(held.backups, "T-002");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(writes).toMatchObject([{ path: "todos/T-003", data: right }]);
    expect(idsOf(cant).toSorted()).toEqual(["T-001", "T-003"]);
  });

  test("whatever still has a problem afterwards is named, also the list", () => {
    const held = database();
    held.documents = without(held.documents, "list");
    held.backups = without(held.backups, "list");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(writes).toEqual([]);
    expect(idsOf(cant)).toEqual(["list", "T-001", "T-002", "T-003"]);
  });

  test("a right to-do keeps a category that the list can't get back", () => {
    const held = database();
    actOn(held, { "T-002": { category: "Garden" } });
    dataOf(held, "list").categories = ["Home"];
    held.backups = without(held.backups, "list");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(writes).toEqual([]);
    expect(idsOf(cant)).toEqual(["T-002", "T-003"]);
  });

  test("a circle is undone where somebody made it without an entry", () => {
    const held = database();
    dataOf(held, "T-002").blockedBy = ["T-001"];
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    expect(writes).toMatchObject([{ path: "todos/T-002" }]);
  });

  test("a right list with an entry because of a to-do stays, and comes back when it is gone", () => {
    const held = database();
    actOn(held, {
      "T-002": { category: "Yard" },
      list: { categories: ["Home", "Garden", "Yard"] },
    });
    expect(restoreList(held, [], NOW)).toEqual({ restored: [], cant: [], writes: [] });
    const right = structuredClone(dataOf(held, "list"));
    held.documents = without(held.documents, "list");
    expect(restoreList(held, [], NOW).writes).toEqual([
      { op: "set", path: "meta/list", data: right },
    ]);
  });

  test("a list and a to-do that were changed without an entry go back together", () => {
    const held = database();
    const right = structuredClone(held.documents);
    dataOf(held, "list").categories = ["Home"];
    dataOf(held, "T-003").category = "Work";
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    write(held, writes);
    expect(held.documents).toEqual(right);
  });

  test("two circles through one to-do are both undone, and nothing else is touched", () => {
    const held = database();
    // T-001 waits for T-002, and T-003 does too.
    dataOf(held, "T-001").blockedBy = [];
    dataOf(held, "T-002").blockedBy = ["T-001", "T-003"];
    dataOf(held, "T-001").details = "Changed without an entry too, and harmless.";
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    expect(writes).toMatchObject([{ path: "todos/T-002" }]);
  });

  test("the list goes back rather than a to-do, when one of them is enough", () => {
    const held = database();
    actOn(held, { "T-003": { category: "Home" } });
    dataOf(held, "list").categories = ["Home"];
    dataOf(held, "T-002").category = "Garden";
    expect(restoreList(held, [], NOW).writes).toMatchObject([{ path: "meta/list" }]);
  });

  test("a list comes back for a category that was taken out with an entry", () => {
    const held = database();
    const at = "2025-05-20T10:00:00Z";
    const list = held.documents.find(({ id }) => id === "list")!;
    const changed = { list: { categories: [["Home", "Garden"], ["Home"]] } };
    list.data = merge(list.data, {
      categories: ["Home"],
      history: { [at]: { by: "Agent", changed } },
    });
    expect(restoreList(held, [], NOW)).toMatchObject({
      cant: [],
      restored: [{ id: "list", lost: [{ at, changed }] }],
    });
  });

  test("a change without an entry that others rely on stays, and one that breaks the list goes", () => {
    const held = database();
    (dataOf(held, "T-001").steps as Parts)["T-001.4"] = { text: "Wait", done: false, order: 4 };
    dataOf(held, "T-003").blockedBy = ["T-099"];
    const todo = held.documents.find(({ id }) => id === "T-002")!;
    const blockedBy = ["T-001.4"];
    todo.data = merge(todo.data, {
      blockedBy,
      history: {
        "2025-05-20T10:00:00Z": {
          by: "person",
          changed: { "T-002": { blockedBy: [[], blockedBy] } },
        },
      },
    });
    dataOf(held, "T-001").blockedBy = [];
    (dataOf(held, "T-001").steps as Record<string, Parts>)["T-001.3"]!.blockedBy = ["T-001.2"];
    const { cant, writes } = restoreList(held, [], NOW);
    expect(cant).toEqual([]);
    expect(writes).toMatchObject([{ path: "todos/T-003", data: { blockedBy: ["T-002"] } }]);
  });

  test("one that only another one needed stays, when that other one stays", () => {
    const held = database();
    actOn(held, { "T-001.4": { text: "Wait" } });
    actOn(held, { "T-002": { blockedBy: ["T-001.4"] } });
    // Somebody put back how both were before, and that fits together.
    for (const id of ["T-001", "T-002"]) {
      held.documents.find((each) => each.id === id)!.data = dataOf(database(), id);
    }
    dataOf(held, "T-003").blockedBy = ["T-099"];
    expect(restoreList(held, [], NOW).writes).toMatchObject([{ path: "todos/T-003" }]);
  });

  test("two that fit each other stay as they are, when the problem is another one", () => {
    const held = database();
    // Each backup waits for a step that only the other backup has.
    const addTo = (id: string, steps: Record<string, unknown>) => {
      const data = merge(dataOf(held, id), { steps });
      held.backups.find((each) => each.id === id)!.data = versionOf(data);
    };
    addTo("T-001", {
      "T-001.2": { blockedBy: ["T-002.3"] },
      "T-001.4": { text: "Wait", done: false, order: 4 },
    });
    addTo("T-002", {
      "T-002.1": { blockedBy: ["T-001.4"] },
      "T-002.3": { text: "Wash it", done: false, order: 3 },
    });
    dataOf(held, "T-003").blockedBy = ["T-099"];
    held.backups = without(held.backups, "T-003");
    const { cant, writes } = restoreList(held, [], NOW);
    expect(writes).toEqual([]);
    expect(idsOf(cant)).toEqual(["T-003"]);
  });

  test("a to-do loses no action to get a tag back", () => {
    const held = database();
    const { writes } = changeList(held, { "T-001": { tags: [], blockedBy: ["T-003"] } }, NOW);
    write(
      held,
      writes.filter(({ path }) => path.startsWith("todos")),
    );
    held.documents = without(held.documents, "T-003");
    held.backups = without(held.backups, "T-003");
    const { cant, writes: none } = restoreList(held, [], NOW);
    expect(none).toEqual([]);
    expect(idsOf(cant)).toEqual(["T-001"]);
  });

  test("a list comes back for a tag too, and when it has no tags at all", () => {
    for (const tags of [["#quick"], undefined]) {
      const held = database();
      const at = "2025-05-20T10:00:00Z";
      const changed = { list: { tags: [["#quick", "#this-week"], tags ?? []] } };
      const list = held.documents.find(({ id }) => id === "list")!;
      const { tags: _, ...others } = merge(list.data, {
        history: { [at]: { by: "Agent", changed } },
      });
      list.data = tags ? { ...others, tags } : others;
      expect(restoreList(held, [], NOW)).toMatchObject({ cant: [], restored: [{ id: "list" }] });
    }
  });

  test("nothing is written when it would only trade one problem for another", () => {
    const held = database();
    actOn(held, { "T-002": { priority: "P3" } });
    dataOf(held, "list").categories = ["Home", "Yard"];
    const todo = held.documents.find(({ id }) => id === "T-002")!;
    todo.data = merge(todo.data, {
      category: "Yard",
      history: {
        "2025-06-01T10:30:00Z": {
          by: "person",
          changed: { "T-002": { category: ["Home", "Yard"] } },
        },
      },
    });
    dataOf(held, "T-003").category = "Work";
    const { cant, writes } = restoreList(held, [], NOW);
    expect(writes).toEqual([]);
    expect(idsOf(cant)).toEqual(["T-003"]);
  });

  test("a step with a wrong ID is damage of its to-do", () => {
    const held = database();
    const { writes } = changeList(held, { "T-002": { priority: "P3" } }, NOW);
    write(
      held,
      writes.filter(({ path }) => path.startsWith("todos")),
    );
    (dataOf(held, "T-002").steps as Parts).foo = { text: "Oops", done: false, order: 9 };
    expect(restoreList(held, [], NOW).restored).toMatchObject([
      { id: "T-002", lost: [{ by: "Claude" }] },
    ]);
    held.backups = without(held.backups, "T-002");
    expect(idsOf(restoreList(held, [], NOW).cant)).toEqual(["T-002"]);
  });

  test("the list loses no action only because it names a to-do that is gone", () => {
    const held = database();
    const { writes } = changeList(
      held,
      { "T-003": { tags: ["#new"] }, list: { tags: ["#quick", "#this-week", "#new"] } },
      NOW,
    );
    write(
      held,
      writes.filter(({ path }) => !path.startsWith("backups")),
    );
    held.documents = without(held.documents, "T-003");
    held.backups = without(held.backups, "T-003");
    const { cant, writes: none } = restoreList(held, [], NOW);
    expect(none).toEqual([]);
    expect(idsOf(cant)).toEqual(["list"]);
  });

  test.each([
    [
      "a circle inside it",
      { steps: { "T-002.1": { blockedBy: ["T-002.2"] }, "T-002.2": { blockedBy: ["T-002.1"] } } },
    ],
    ["no category", { category: "" }],
  ])("a to-do with %s is damaged by itself", (_, damage) => {
    const held = database();
    const right = structuredClone(dataOf(held, "T-002"));
    const { writes } = changeList(held, { "T-002": { priority: "P3" } }, NOW);
    write(
      held,
      writes.filter(({ path }) => path.startsWith("todos")),
    );
    const todo = held.documents.find(({ id }) => id === "T-002")!;
    todo.data = merge(todo.data, damage);
    expect(restoreList(held, [], NOW).writes).toMatchObject([{ data: right }]);
  });

  test("the backup has the version that came back, whatever the older ones are like", () => {
    const held = database();
    for (const priority of ["P3", "P0", "P1"]) {
      actOn(held, { "T-002": { priority } });
    }
    const backup = held.backups.find(({ id }) => id === "T-002")!;
    const versions = backup.data.versions as Record<string, [Parts]>;
    // Without its History, the oldest one belongs in the place of the one that comes back.
    const [place] = Object.entries(versions).find(([, [{ priority }]]) => priority === "P3")!;
    versions[place] = [{ title: "Oops" }];
    write(held, restoreList(held, ["T-002"], NOW).writes);
    const { data } = held.backups.find(({ id }) => id === "T-002")!;
    expect(dataOf(held, "T-002").priority).toBe("P0");
    expect(Object.values(data.versions as Record<string, [Parts]>).flat()).toContainEqual(
      dataOf(held, "T-002"),
    );
  });

  test("a change with an entry stays, also before it has a backup", () => {
    const held = database();
    const { writes } = changeList(held, { "T-002": { category: "Garden" } }, NOW);
    write(
      held,
      writes.filter(({ path }) => path.startsWith("todos")),
    );
    dataOf(held, "list").categories = ["Home"];
    held.backups = without(held.backups, "list");
    expect(restoreList(held, [], NOW).writes).toEqual([]);
  });
});

describe("by name", () => {
  test("a to-do that is gone comes back in its newest version, also without its blocker", () => {
    const held = database();
    const right = dataOf(held, "T-003");
    held.documents = held.documents.filter(({ id }) => id !== "T-003" && id !== "T-002");
    const { cant, writes } = restoreList(held, ["T-003"], NOW);
    expect(writes).toEqual([{ op: "set", path: "todos/T-003", data: right }]);
    expect(cant).toMatchObject([{ id: "T-003" }]);
  });

  test("a damaged to-do comes back in its newest version", () => {
    const held = database();
    write(held, changeList(held, { "T-002": { priority: "P3" } }, NOW).writes);
    const right = structuredClone(dataOf(held, "T-002"));
    dataOf(held, "T-002").title = 7;
    expect(restoreList(held, ["T-002"], NOW).writes).toMatchObject([{ data: right }]);
  });

  test("what another to-do loses by it is named, and old problems of others are not", () => {
    const held = database();
    write(held, changeList(held, { "T-002.3": { text: "Wash it" } }, NOW).writes);
    write(held, changeList(held, { "T-003": { blockedBy: ["T-002.3"] } }, NOW).writes);
    dataOf(held, "T-001").priority = "High";
    const { cant, restored } = restoreList(held, ["T-002"], NOW);
    expect(restored).toMatchObject([{ id: "T-002" }]);
    expect(cant).toMatchObject([
      { id: "T-003", problems: ["blocked by T-002.3, which is not in the list"] },
    ]);
  });

  test("a problem that it still has afterwards is named", () => {
    const held = database();
    write(held, changeList(held, { "T-003": { priority: "P1" } }, NOW).writes);
    held.documents = held.documents.filter(({ id }) => id !== "T-002");
    const { cant, restored } = restoreList(held, ["T-003"], NOW);
    expect(restored).toMatchObject([{ id: "T-003" }]);
    expect(cant).toMatchObject([
      { id: "T-003", problems: ["blocked by T-002, which is not in the list"] },
    ]);
  });

  test("the same to-do twice is one write", () => {
    const held = database();
    write(held, changeList(held, { "T-002": { priority: "P3" } }, NOW).writes);
    const { writes } = restoreList(held, ["T-002", "T-002"], NOW);
    expect(writes.map(({ path }) => path)).toEqual(["todos/T-002", "backups/T-002"]);
  });

  test("says when there is no backup, and when one can't be read", () => {
    const held = database();
    held.documents = held.documents.filter(({ id }) => id !== "T-003");
    held.backups.find(({ id }) => id === "T-003")!.data = { versions: "none" };
    expect(restoreList(held, ["T-077", "T-003"], NOW).cant).toEqual([
      { id: "T-077", title: "", problems: ["it has no backup"] },
      { id: "T-003", title: "", problems: ["its backup can't be read"] },
    ]);
  });
});
