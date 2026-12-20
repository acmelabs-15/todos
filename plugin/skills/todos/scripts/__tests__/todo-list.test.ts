import { expect, test } from "bun:test";

import { $ } from "bun";

import { exportFile } from "../../assets/page/export-file";
import { versionsIn } from "../backups";
import { listDocuments } from "../documents";
import { FORMAT } from "../format";
import { workOut } from "../todo-rules";
import { pageFingerprint } from "../upgrade";
import type { Stamp } from "../upgrade";
import { picnicList } from "./fixtures/lists";

const skill = `${import.meta.dir}/../..`;
const folder = (await $`mktemp -d`.text()).trim();

async function run(args: string[], script = `${skill}/scripts/todo-list.ts`, stdin = "") {
  const { exitCode, stdout, stderr } = await $`bun ${script} ${args} < ${new Response(stdin)}`
    .cwd(folder)
    .nothrow()
    .quiet();
  return { exitCode, out: stdout.toString(), err: stderr.toString() };
}

async function saved(name: string, content: unknown) {
  await Bun.write(
    `${folder}/${name}`,
    typeof content === "string" ? content : JSON.stringify(content),
  );
  return name;
}

test("check passes a right list", async () => {
  const { exitCode, out } = await run(["check", await saved("right.json", picnicList())]);
  expect(JSON.parse(out)).toEqual({ ok: true, problems: [] });
  expect(exitCode).toBe(0);
});

test("check runs from an installed copy of the skill, outside this repository", async () => {
  await $`cp -R ${skill} ${folder}/installed`;
  const { exitCode } = await run(
    ["check", await saved("right.json", picnicList())],
    `${folder}/installed/scripts/todo-list.ts`,
  );
  expect(exitCode).toBe(0);
});

test("check prints each problem and fails", async () => {
  const list = picnicList();
  list.todos[1]!.priority = "High" as never;
  const { exitCode, out } = await run(["check", await saved("wrong.json", list)]);
  expect(JSON.parse(out).problems).toEqual([
    { id: "T-002", problem: "priority is High; use P0, P1, P2, P3" },
  ]);
  expect(exitCode).toBe(1);
});

/** What db_list saves: a document in each line, beside its id and its version. */
const savedBy = (documents: Record<string, object>, collection: string) =>
  Object.entries(documents)
    .filter(([path]) => path.startsWith(`${collection}/`))
    .map(([path, data], index) =>
      JSON.stringify({ notice: "data", data, id: path.split("/")[1], version: index + 1 }),
    )
    .join("\n");

/** The stamp of a list that this release brought up to date. */
const currentStamp = async (): Promise<Stamp> => ({
  format: FORMAT,
  page: await pageFingerprint(),
});

test("read puts saved documents together as the list that page made them from", async () => {
  const documents = listDocuments(picnicList());
  const meta = await saved("meta.txt", savedBy(documents, "meta"));
  const todos = await saved("todos.txt", `${savedBy(documents, "todos")}\n`);
  const { exitCode, out } = await run(["read", meta, todos]);
  expect(exitCode).toBe(0);
  const path = await saved("read.json", out);
  expect((await run(["check", path])).exitCode).toBe(0);
  const { files } = JSON.parse((await run(["page", path, "again"])).out) as {
    files: { path: string; file_path: string }[];
  };
  // The stamp is no document of the list. Its own test checks it.
  for (const { path: name, file_path } of files.filter(({ path: each }) => each !== "meta/stamp")) {
    const data = await Bun.file(file_path).json();
    const [collection, id] = name.split("/");
    // Each to-do comes with its first backup.
    expect([name, collection === "backups" ? versionsIn(data) : data]).toEqual([
      name,
      collection === "backups"
        ? [documents[id === "list" ? "meta/list" : `todos/${id}`]]
        : documents[name],
    ]);
  }
});

test("read says which collection is missing, and refuses a file that db_list did not save", async () => {
  const todos = await saved("todos.txt", savedBy(listDocuments(picnicList()), "todos"));
  expect((await run(["read", todos])).err).toContain("save the collections meta and todos");
  const empty = await saved("empty.txt", '{"id":"T-001","data":null}');
  expect((await run(["read", empty])).err).toContain("a line has no id and data");
  const meta = await saved("meta.txt", savedBy(listDocuments(picnicList()), "meta"));
  const withoutTodos = await run(["read", meta]);
  expect(withoutTodos.err).toContain("no file has a to-do; save the collection todos too");
  expect(withoutTodos.exitCode).toBe(2);
});

test("status with a number prints only that many, and none that is done", async () => {
  const list = picnicList();
  const path = await saved("some.json", {
    ...list,
    todos: list.todos.map((todo) =>
      todo.id === "T-002"
        ? { ...todo, steps: todo.steps.map((step) => ({ ...step, done: true })) }
        : todo,
    ),
  });
  const { out } = await run(["status", path, "1"]);
  expect((JSON.parse(out) as { id: string }[]).map(({ id }) => id)).toEqual(["T-003"]);
  expect((await run(["status", path, "some"])).exitCode).toBe(2);
});

test("status prints each to-do's status, next step and blockers, in the order to do them", async () => {
  const { exitCode, out } = await run(["status", await saved("right.json", picnicList())]);
  const [first, second, third] = JSON.parse(out);
  expect(first).toEqual({
    id: "T-002",
    title: "Buy a blanket",
    status: "In progress",
    isFree: true,
    nextStep: "T-002.1 Order one online",
    category: "Home",
    priority: "P2",
    steps: [
      { id: "T-002.1", text: "Order one online", done: false },
      { id: "T-002.2", text: "Measure the old one", done: true },
    ],
  });
  expect(second).toMatchObject({
    id: "T-003",
    status: "Blocked",
    isFree: false,
    nextStep: "T-003.1 Fill the can",
    waitsFor: ["T-002"],
  });
  expect(third).toMatchObject({
    id: "T-001",
    status: "Blocked",
    isFree: true,
    nextStep: "T-001.2 Invite two friends",
    due: "2030-06-01",
    details: "Somewhere with shade.",
  });
  expect(exitCode).toBe(0);
});

/** The file that a command wrote for a document. */
const fileOf = (out: string, path: string) =>
  (JSON.parse(out) as { files: { path: string; file_path: string }[] }).files.find(
    (file) => file.path === path,
  )!.file_path;

test("page takes a list that leaves out parts with no value, and writes its first History", async () => {
  const list = picnicList();
  const noValue = (value: unknown) => value === "" || (Array.isArray(value) && !value.length);
  const short = {
    ...list,
    todos: list.todos.map((todo) =>
      Object.fromEntries(Object.entries(todo).filter(([, value]) => !noValue(value))),
    ),
  };
  for (const todo of short.todos) {
    delete todo.history;
  }
  const { exitCode, out } = await run(["page", await saved("short.json", short), "short"]);
  const { history } = await Bun.file(fileOf(out, "todos/T-003")).json();
  expect(Object.values(history)).toEqual([
    { by: "Claude", changed: { "T-003": { title: ["", "Water the tomatoes"] } } },
  ]);
  expect(exitCode).toBe(0);
  const other = await run(["page", "short.json", "other", "Codex"]);
  const entries = Object.values((await Bun.file(fileOf(other.out, "todos/T-003")).json()).history);
  expect(entries).toMatchObject([{ by: "Codex" }]);
});

test("page writes the page and its data, and prints the database calls", async () => {
  const { exitCode, out } = await run(["page", await saved("right.json", picnicList()), "built"]);
  const { html, files } = JSON.parse(out);
  expect(await Bun.file(html).text()).toContain("<title>Summer plans</title>");
  expect(files.map(({ op, path }: { op: string; path: string }) => `${op} ${path}`)).toContain(
    "set todos/T-003",
  );
  expect(await Bun.file(fileOf(out, "todos/T-003")).json()).toMatchObject({
    title: "Water the tomatoes",
    steps: { "T-003.1": { text: "Fill the can", done: false, order: 1 } },
  });
  expect(await Bun.file(fileOf(out, "meta/stamp")).json()).toEqual(await currentStamp());
  expect(exitCode).toBe(0);
});

test("page says with its own exit code that it can't write, so it isn't taken for a wrong list", async () => {
  const inTheWay = await saved("in-the-way", "a file");
  const { exitCode, out } = await run([
    "page",
    await saved("right.json", picnicList()),
    `${inTheWay}/built`,
  ]);
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});

test("page refuses a list with problems", async () => {
  const { exitCode, out, err } = await run([
    "page",
    await saved("wrong.json", { ...picnicList(), categories: ["Home"] }),
    "wrong",
  ]);
  expect(err).toContain("wrong.json has 1 problem(s); run check first");
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});

const USAGE = "usage: bun todo-list.ts <command>";

test.each([
  [["check", "missing.json"], "cannot read missing.json"],
  [["check", await saved("broken.json", "{ not json")], "cannot read broken.json as a list"],
  [["check", "right.json", "other.json"], "cannot read other.json"],
  [["check", "right.json", "right.json"], "name one list, or the saved files of one database"],
  [["change", "-", "there"], USAGE],
  [["restore", "there"], USAGE],
  [["history", "yesterday", "right.json"], "yesterday is not a time in UTC"],
  [["export", "csv", "there", "my page", "right.json"], "my page is not the slug of a page"],
  [["export", "pdf", "there", "address", "right.json"], USAGE],
  [["page", "right.json"], USAGE],
  [["tidy"], USAGE],
])("says what went wrong for %p", async (args, message) => {
  const { exitCode, out, err } = await run(args);
  expect(err).toContain(message);
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});

test("status says that a to-do which is done is not free to do", async () => {
  const list = picnicList();
  list.todos[1]!.steps[0]!.done = true;
  const { out } = await run(["status", await saved("one-done.json", list)]);
  expect(
    (JSON.parse(out) as { id: string; isFree: boolean }[]).map(({ id, isFree }) => [id, isFree]),
  ).toEqual([
    ["T-003", true],
    ["T-001", true],
    ["T-002", false],
  ]);
});

test("read keeps a to-do with a wrong ID, and check names it", async () => {
  const documents = listDocuments(picnicList());
  const meta = await saved("wrong-meta.txt", savedBy(documents, "meta"));
  const todos = await saved(
    "wrong-todos.txt",
    savedBy(documents, "todos").replace('"id":"T-003"', '"id":"todo-3"'),
  );
  const { out } = await run(["read", meta, todos]);
  const checked = await run(["check", await saved("wrong-id.json", out)]);
  expect(checked.exitCode).toBe(1);
  expect(checked.out).toContain("todo-3");
});

/** The files of a database as db_list saves them. */
/** A page's saved database: by default up to date, with the stamp that `upgrade` writes, or with none from before the stamp. */
async function database(
  name: string,
  documents = listDocuments(picnicList()),
  stamp: Stamp | null | "current" = "current",
) {
  const stamped =
    stamp === null
      ? documents
      : { ...documents, "meta/stamp": stamp === "current" ? await currentStamp() : stamp };
  return [
    await saved(`${name}-meta.txt`, savedBy(stamped, "meta")),
    await saved(`${name}-todos.txt`, savedBy(stamped, "todos")),
  ];
}

const unstamped = (name: string) => database(name, undefined, null);

test("upgrade gives a list from before the stamp the new page and its first stamp, and nothing else", async () => {
  const { exitCode, out } = await run(["upgrade", "upgraded", ...(await unstamped("old"))]);
  expect(exitCode).toBe(0);
  const { upgrade, html, files } = JSON.parse(out);
  expect(upgrade).toBe("page");
  expect(await Bun.file(html).text()).toContain("<title>Summer plans</title>");
  expect(files.map(({ op, path }: { op: string; path: string }) => `${op} ${path}`)).toEqual([
    "set meta/stamp",
  ]);
  expect(await Bun.file(fileOf(out, "meta/stamp")).json()).toEqual(await currentStamp());
});

test("upgrade leaves a list alone that is up to date", async () => {
  const { exitCode, out } = await run(["upgrade", "upgraded", ...(await database("current"))]);
  expect(exitCode).toBe(0);
  expect(JSON.parse(out)).toEqual({ upgrade: "none" });
});

test("upgrade changes nothing in a list that is newer than the skill, and neither do change and restore", async () => {
  const newer = await database("newer", undefined, { format: FORMAT + 1, page: "x" });
  const { exitCode, out, err } = await run(["upgrade", "upgraded", ...newer]);
  expect(exitCode).toBe(2);
  expect(out).toBe("");
  expect(err).toContain("install the newest release of the skill");
  for (const args of [
    ["change", "-", "changed"],
    ["restore", "restored"],
  ]) {
    const refused = await run([...args, ...newer], undefined, '{"T-002": {"done": true}}');
    expect(refused.exitCode).toBe(2);
    expect(refused.err).toContain("install the newest release");
  }
});

test("upgrade refuses saved files without meta/list, so that it never stamps a list it can't see", async () => {
  const [, todos] = await database("listless");
  const { exitCode, err } = await run(["upgrade", "upgraded", todos!]);
  expect(exitCode).toBe(2);
  expect(err).toContain("meta/list");
});

test("upgrade takes the stamp only from meta, and check names one among the to-dos", async () => {
  const documents = { ...listDocuments(picnicList()), "todos/stamp": { format: 1, page: "x" } };
  const files = await database("misplaced", documents, null);
  const { out } = await run(["upgrade", "upgraded", ...files]);
  const writes = JSON.parse(out).files.map(
    ({ op, path }: { op: string; path: string }) => `${op} ${path}`,
  );
  expect(writes).toEqual(["set meta/stamp"]);
  expect((await run(["check", ...files])).out).toContain("stamp");
});

test("a list that changed its title is still up to date", async () => {
  const documents = listDocuments(picnicList());
  const renamed = {
    ...documents,
    "meta/list": { ...documents["meta/list"], title: "Autumn plans" },
  };
  const files = await database("renamed", renamed);
  const changed = await run(
    ["change", "-", "changed", ...files],
    undefined,
    '{"T-002": {"done": true}}',
  );
  expect(changed.exitCode).toBe(0);
});

test("read, status, history and check work on a list that isn't up to date", async () => {
  const old = await unstamped("readable");
  for (const args of [["read"], ["status"], ["history", "2025-05-01T20:00:00Z"], ["check"]]) {
    expect((await run([...args, ...old])).exitCode).toBe(0);
  }
});

test("change and restore refuse a list that upgrade hasn't brought up to date", async () => {
  const old = await unstamped("stale");
  const changed = await run(
    ["change", "-", "changed", ...old],
    undefined,
    '{"T-002": {"done": true}}',
  );
  expect(changed.exitCode).toBe(2);
  expect(changed.err).toContain("run upgrade first");
  const restored = await run(["restore", "restored", ...old]);
  expect(restored.exitCode).toBe(2);
  expect(restored.err).toContain("run upgrade first");
});

test("history prints what happened after a time, the oldest first", async () => {
  const { out } = await run(["history", "2025-05-01T20:00:00Z", ...(await database("since"))]);
  expect(JSON.parse(out)).toEqual([
    {
      at: "2025-05-02T09:30:00Z",
      by: "person",
      id: "T-001",
      title: "Plan the picnic",
      changed: { "T-001.1": { done: [false, true] } },
    },
  ]);
});

test("change takes the changes from stdin, and prints what to hand to the database", async () => {
  const files = await database("change");
  const { exitCode, out } = await run(
    ["change", "-", "changed", ...files],
    undefined,
    '{"T-002": {"done": true}}',
  );
  expect(exitCode).toBe(0);
  const { changed, files: writes } = JSON.parse(out);
  expect(changed).toEqual([{ id: "T-002", title: "Buy a blanket", status: "Done" }]);
  expect(writes).toMatchObject([
    { op: "update", path: "todos/T-002", ifVersion: 2 },
    { op: "set", path: "backups/T-002" },
  ]);
  expect(await Bun.file(writes[0].file_path).json()).toMatchObject({
    steps: { "T-002.1": { done: true } },
  });
  const refused = await run(["change", "-", "changed", ...files], undefined, "{ not json");
  expect(refused.err).toContain("the changes are not JSON");
  const list = await run(["change", "-", "changed", "right.json"], undefined, "{}");
  expect(list.err).toContain("save the collections meta, todos and backups");
});

test("restore prints what comes back, and fails when something can't", async () => {
  const documents = listDocuments(picnicList());
  const { files } = JSON.parse(
    (await run(["page", await saved("right.json", picnicList()), "first"])).out,
  ) as { files: { path: string; file_path: string }[] };
  const backups = await Promise.all(
    files
      .filter(({ path }) => path.startsWith("backups/"))
      .map(async ({ path, file_path }) => [path, await Bun.file(file_path).json()] as const),
  );
  const ruined = await database("ruined", { ...documents, "todos/T-002": { title: "Oops" } });
  const backup = await saved("backups.txt", savedBy(Object.fromEntries(backups), "backups"));
  const { exitCode, out } = await run(["restore", "restored", ...ruined, backup]);
  expect(exitCode).toBe(0);
  const { restored, files: writes } = JSON.parse(out);
  expect(restored).toMatchObject([{ id: "T-002", lost: [] }]);
  expect(await Bun.file(writes[0].file_path).json()).toEqual(documents["todos/T-002"]);
  const part = await saved(
    "part.txt",
    savedBy(Object.fromEntries(backups.filter(([path]) => path !== "backups/T-002")), "backups"),
  );
  expect((await run(["restore", "restored", ...ruined, part])).exitCode).toBe(1);
  expect((await run(["restore", "restored", ...ruined])).err).toContain("no file has a backup");
});

test("restore brings back a deleted meta/list, because the stamp beside it says the list is up to date", async () => {
  const { "meta/list": list, ...documents } = listDocuments(picnicList());
  const { files } = JSON.parse(
    (await run(["page", await saved("listless.json", picnicList()), "first"])).out,
  ) as { files: { path: string; file_path: string }[] };
  const backups = await Promise.all(
    files
      .filter(({ path }) => path.startsWith("backups/"))
      .map(async ({ path, file_path }) => [path, await Bun.file(file_path).json()] as const),
  );
  const gone = await database("gone", documents);
  const backup = await saved(
    "listless-backups.txt",
    savedBy(Object.fromEntries(backups), "backups"),
  );
  const { exitCode, out, err } = await run(["restore", "restored", ...gone, backup]);
  expect(err).toBe("");
  expect(exitCode).toBe(0);
  const { files: writes } = JSON.parse(out) as { files: { path: string; file_path: string }[] };
  const written = writes.find(({ path }) => path === "meta/list");
  expect(await Bun.file(written!.file_path).json()).toEqual(list);
});

test("restore brings back only meta/list of an older list that lost it, and says that upgrade comes next (DEC-067)", async () => {
  const { "meta/list": list, ...documents } = listDocuments(picnicList());
  const { files } = JSON.parse(
    (await run(["page", await saved("older.json", picnicList()), "first"])).out,
  ) as { files: { path: string; file_path: string }[] };
  const backups = await Promise.all(
    files
      .filter(({ path }) => path.startsWith("backups/"))
      .map(async ({ path, file_path }) => [path, await Bun.file(file_path).json()] as const),
  );
  const backup = await saved("older-backups.txt", savedBy(Object.fromEntries(backups), "backups"));
  // An older list, with no stamp, has lost its list, and a to-do is damaged too.
  const gone = await database("older", { ...documents, "todos/T-002": { title: "Oops" } }, null);
  expect((await run(["upgrade", "upgraded", ...gone])).err).toContain("meta/list");
  const { exitCode, out, err } = await run(["restore", "restored", ...gone, backup]);
  expect(err).toBe("");
  expect(exitCode).toBe(0);
  const said = JSON.parse(out) as {
    restored: { id: string }[];
    files: { path: string; file_path: string }[];
    next: string;
  };
  expect(said.files.map(({ path }) => path)).toEqual(["meta/list"]);
  expect(await Bun.file(said.files[0]!.file_path).json()).toEqual(list);
  expect(said.restored.map(({ id }) => id)).toEqual(["list"]);
  expect(said.next).toContain("upgrade");
  // A list that is newer than the skill stays refused, also without its list.
  const newer = await database("newer", documents, { format: FORMAT + 1, page: "x" });
  expect((await run(["restore", "restored", ...newer, backup])).err).toContain(
    "install the newest release",
  );
});

test("restore of a lost meta/list before the upgrade refuses IDs and names a missing backup (DEC-067)", async () => {
  const { "meta/list": list, ...documents } = listDocuments(picnicList());
  const { files } = JSON.parse(
    (await run(["page", await saved("old-page.json", picnicList()), "first"])).out,
  ) as { files: { path: string; file_path: string }[] };
  const backups = Object.fromEntries(
    await Promise.all(
      files
        .filter(({ path }) => path.startsWith("backups/"))
        .map(async ({ path, file_path }) => [path, await Bun.file(file_path).json()] as const),
    ),
  );
  // A stamp with the current format and an older page: not up to date either.
  const gone = await database("old-page", documents, { format: FORMAT, page: "older" });
  const backup = await saved("old-page-backups.txt", savedBy(backups, "backups"));
  const { out } = await run(["restore", "restored", ...gone, backup]);
  expect(await Bun.file(JSON.parse(out).files[0].file_path).json()).toEqual(list);
  const ids = await run(["restore", "restored", ...gone, backup, "T-001"]);
  expect(ids.err).toContain("restore without IDs, then run upgrade");
  const { "backups/list": _, ...others } = backups;
  const without = await saved("no-list-backup.txt", savedBy(others, "backups"));
  const missing = await run(["restore", "restored", ...gone, without]);
  expect(missing.err).toContain("the saved backups have no version of it");
});

const ADDRESS = "https://claude.ai/artifact/0a1b2c3d-0000-4000-8000-000000000000";

test.each(["csv", "json"] as const)(
  "export writes the same %s file as the page",
  async (format) => {
    const list = picnicList();
    const { exitCode, out } = await run(
      ["export", format, "out", ADDRESS, ...(await database("export")), "T-001", "T-003"],
      // An installed skill has no packages.
      `${folder}/installed/scripts/todo-list.ts`,
    );
    expect(exitCode).toBe(0);
    const { file, todos } = JSON.parse(out);
    expect(file).toBe(`${folder}/out/Summer plans.${format}`);
    expect(todos).toBe(2);
    const { todos: all, ...about } = list;
    const text = await Bun.file(file).text();
    const { data } = exportFile(
      {
        about,
        todos: workOut(all).filter(({ id }) => id !== "T-002"),
        isWhole: false,
        address: { id: ADDRESS.slice(-36), url: ADDRESS },
        at: format === "json" ? JSON.parse(text).exported : "",
      },
      format,
    );
    expect(text).toBe(data);
  },
);

test("read makes the same database again from a JSON export, and says when one is not whole", async () => {
  const list = picnicList();
  list.history = [
    {
      at: "2025-05-04T09:30:00Z",
      by: "Claude",
      changed: { list: { title: ["Old plans", "Summer plans"] } },
      because: "",
      reverts: "",
    },
  ];
  Object.assign(list.todos[1]!, {
    steps: [],
    done: true,
    started: true,
    suggestion: "Wash it first.",
  });
  list.todos[2]!.steps[1]!.order = 0.5;
  list.todos[2]!.steps.reverse();
  const documents = listDocuments(list);
  const files = await database("whole", documents);
  const { file } = JSON.parse((await run(["export", "json", "whole", ADDRESS, ...files])).out);
  const { out, err } = await run(["read", file]);
  expect(listDocuments(JSON.parse(out))).toEqual(documents);
  expect(err).toBe("3 to-do(s)\n");
  const part = JSON.parse(
    (await run(["export", "json", "part", ADDRESS, ...files, "T-001"])).out,
  ).file;
  expect((await run(["read", part])).err).toContain("left some to-dos out");
});

test("help prints every command", async () => {
  const { exitCode, out } = await run(["help"]);
  expect(exitCode).toBe(0);
  expect(out).toContain("restore <folder>");
});
