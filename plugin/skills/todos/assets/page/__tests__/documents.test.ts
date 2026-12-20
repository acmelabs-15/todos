import { describe, expect, test } from "bun:test";

import { added, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { listDocuments } from "../../../scripts/documents";
import type { Stored } from "../../../scripts/documents";
import type { Database, Snapshot, Snapshots } from "../claude";
import { follow, readAbout } from "../documents";

const documents = () => listDocuments(picnicList());
const todoDocuments = (): Stored[] =>
  ["T-001", "T-002", "T-003"].map((id) => ({ id, data: documents()[`todos/${id}`]! }));

/** A database whose answers a test gives, and what the page read from each. */
function listening() {
  const heard: Parameters<Parameters<typeof follow>[1]["todos"]>[0][] = [];
  let tell: (from: Snapshots) => void = () => {};
  const db = {
    doc: () => ({ onSnapshot: () => () => {} }),
    collection: () => ({
      onSnapshot(next: typeof tell) {
        tell = next;
        return () => {};
      },
    }),
  } as unknown as Database;
  follow(db, {
    about: () => {},
    todos: (read) => heard.push(read),
    format: () => {},
    failed: () => {},
  });
  return { heard, tell: (from: Snapshots) => tell(from) };
}

/** What the page makes of these documents. */
function readTodos(stored: Stored[]) {
  const { heard, tell } = listening();
  tell({ docs: stored.map(({ id, data }) => ({ id, exists: true, data: () => data })) });
  return heard[0]!;
}

describe("the to-dos of the page's database", () => {
  test("come back as the list had them", () =>
    expect(readTodos(todoDocuments())).toEqual({ todos: picnicList().todos, damaged: [] }));
  test("can be without steps, and then leave them out", () =>
    expect(
      readTodos([{ id: "T-001", data: { title: "Sweep", category: "Home", priority: "P2" } }]),
    ).toMatchObject({ todos: [{ id: "T-001", steps: [], done: false }], damaged: [] }));
  test.each([
    ["steps", "none"],
    ["steps", { "T-001.1": "Pick a park" }],
    ["title", 7],
    ["due", "soon"],
    ["priority", "High"],
    ["history", "Checked"],
  ])("can still be drawn when one has a wrong %s (%p), and it is named", (part, value) => {
    const [first, ...others] = todoDocuments();
    const wrong = { id: "T-001", data: { ...first!.data, [part]: value } };
    const { todos, damaged } = readTodos([wrong, ...others]);
    expect(todos).toHaveLength(3);
    expect(todos[0]).toMatchObject({ id: "T-001" });
    expect(todos[0]!.due).toBe(part === "due" ? "" : "2030-06-01");
    expect(todos[0]!.priority).toBe(part === "priority" ? "P2" : "P1");
    expect(damaged).toEqual(["T-001"]);
  });
  test("leave out an entry whose time can't be read, because it can't be drawn", () => {
    const history = {
      yesterday: { by: "Claude", changed: { "T-001": { due: ["", "2030-06-01"] } } },
      "2025-05-01T14:00:00Z": { by: "Claude", changed: { "T-001": { title: ["", "Sweep"] } } },
    };
    const { todos } = readTodos([{ id: "T-001", data: { title: "Sweep", history } }]);
    expect(todos[0]!.history).toEqual([added("T-001", "Sweep")]);
  });
});

test("a to-do or a step with an ID that can't be one is left out, and it is named", () => {
  const [first, second] = todoDocuments();
  const steps = { ...(first!.data.steps as object), 'T-001.4"]': { text: "Eat", done: false } };
  const { todos, damaged } = readTodos([
    { id: "T-001", data: { ...first!.data, steps } },
    { id: 'T-0"02', data: second!.data },
  ]);
  expect(todos.map(({ id }) => id)).toEqual(["T-001"]);
  expect(todos[0]!.steps).toEqual(picnicList().todos[0]!.steps);
  expect(damaged).toEqual(["T-001", 'T-0"02']);
});

test("what the page knows about the list survives an unknown time zone", () => {
  const { "meta/list": about } = documents();
  expect(readAbout(about!)).toMatchObject({
    title: "Summer plans",
    timeZone: "America/New_York",
    categories: ["Home", "Garden"],
  });
  expect(readAbout({ ...about, timeZone: "East Coast" }).timeZone).toBe("");
  expect(readAbout({})).toMatchObject({ title: "", categories: [], tags: [], history: [] });
});

test("an empty answer from the cache is not an empty list", () => {
  const { heard, tell } = listening();
  tell({ docs: [], metadata: { fromCache: true } });
  expect(heard).toEqual([]);
  tell({ docs: [], metadata: { fromCache: false } });
  expect(heard).toEqual([{ todos: [], damaged: [] }]);
});

test("a to-do whose document did not change stays the same, so that nothing is worked out again", () => {
  const { heard, tell } = listening();
  const snapshots = () =>
    todoDocuments().map(({ id, data }) => ({ id, exists: true, data: () => data }));
  const [first, ...others] = snapshots();
  tell({ docs: [first!, ...others] });
  tell({ docs: [snapshots()[0]!, ...others] });
  expect(heard[1]).toEqual(heard[0]);
  expect(heard[1]!.todos[0]).not.toBe(heard[0]!.todos[0]);
  expect(heard[1]!.todos[1]).toBe(heard[0]!.todos[1]);
});

test("a to-do with a blocker that can never be done is named", () => {
  const damagedBy = (...blockers: string[]) => {
    const list = picnicList();
    list.todos[1]!.blockedBy = blockers;
    return readTodos(
      Object.entries(listDocuments(list))
        .filter(([path]) => path.startsWith("todos/"))
        .map(([path, data]) => ({ id: path.slice("todos/".length), data })),
    ).damaged;
  };
  expect(damagedBy()).toEqual([]);
  expect(damagedBy("T-999")).toEqual(["T-002"]);
  // The blanket blocks the tomatoes already.
  expect(damagedBy("T-003")).toHaveLength(1);
});

test("an entry that is far ahead of the clock is left out, and its to-do is named", () => {
  const [first] = todoDocuments();
  const history = {
    ...(first!.data.history as object),
    "2999-01-01T00:00:00Z": { by: "Claude", changed: { "T-001": { due: ["", "2030-06-01"] } } },
  };
  const { todos, damaged } = readTodos([{ id: "T-001", data: { ...first!.data, history } }]);
  expect(todos[0]!.history.map(({ at }) => at.slice(0, 4))).not.toContain("2999");
  expect(damaged).toEqual(["T-001"]);
});

test("the page hears the format of the list from its stamp, and format 1 when it has none", () => {
  const formats: number[] = [];
  const answers = new Map<string, (snapshot: Snapshot) => void>();
  const db = {
    doc: (path: string) => ({
      onSnapshot(next: (snapshot: Snapshot) => void) {
        answers.set(path, next);
        return () => {};
      },
    }),
    collection: () => ({ onSnapshot: () => () => {} }),
  } as unknown as Database;
  follow(db, {
    about: () => {},
    todos: () => {},
    format: (format) => formats.push(format),
    failed: () => {},
  });
  const stamp = answers.get("meta/stamp")!;
  stamp({ id: "stamp", exists: false, data: () => ({}) });
  stamp({ id: "stamp", exists: true, data: () => ({ format: 2, page: "4b77dd5b046b4324" }) });
  stamp({ id: "stamp", exists: true, data: () => ({ format: "two" }) });
  expect(formats).toEqual([1, 2, 1]);
});
