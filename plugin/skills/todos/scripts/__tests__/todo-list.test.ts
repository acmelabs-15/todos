import { expect, test } from "bun:test";

import { $ } from "bun";

import { listDocuments } from "../documents";
import { picnicList } from "./fixtures/lists";

const skill = `${import.meta.dir}/../..`;
const folder = (await $`mktemp -d`.text()).trim();

async function run(args: string[], script = `${skill}/scripts/todo-list.ts`) {
  const { exitCode, stdout, stderr } = await $`bun ${script} ${args}`.cwd(folder).nothrow().quiet();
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
  for (const { path: name, file_path } of files) {
    expect([name, await Bun.file(file_path).json()]).toEqual([name, documents[name]]);
  }
});

test("read says which collection is missing, and refuses a file that db_list did not save", async () => {
  const todos = await saved("todos.txt", savedBy(listDocuments(picnicList()), "todos"));
  expect((await run(["read", todos])).err).toContain("save the collections meta and todos");
  const empty = await saved("empty.txt", '{"id":"T-001","data":null}');
  expect((await run(["read", empty])).err).toContain("a line has no id and data");
  expect((await run(["read", await saved("right.json", picnicList())])).err).toContain(
    "cannot read right.json as saved documents",
  );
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
  expect(JSON.parse(out)).toEqual([
    {
      id: "T-002",
      title: "Buy a blanket",
      status: "In progress",
      priority: "P2",
      due: "",
      nextStep: "T-002.1 Order one online",
      isFree: true,
      blockers: [],
      suggestion: "",
    },
    {
      id: "T-003",
      title: "Water the tomatoes",
      status: "Blocked",
      priority: "P0",
      due: "",
      nextStep: "T-003.1 Fill the can",
      isFree: false,
      blockers: ["T-002"],
      suggestion: "",
    },
    {
      id: "T-001",
      title: "Plan the picnic",
      status: "Blocked",
      priority: "P1",
      due: "2030-06-01",
      nextStep: "T-001.2 Invite two friends",
      isFree: true,
      blockers: ["T-002"],
      suggestion: "",
    },
  ]);
  expect(exitCode).toBe(0);
});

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
  const { history } = await Bun.file(JSON.parse(out).files.at(-1).file_path).json();
  expect(Object.values(history)).toEqual([
    { by: "Claude", changed: { "T-003": { title: ["", "Water the tomatoes"] } } },
  ]);
  expect(exitCode).toBe(0);
  const other = JSON.parse((await run(["page", "short.json", "other", "Codex"])).out);
  const entries = Object.values((await Bun.file(other.files.at(-1).file_path).json()).history);
  expect(entries).toMatchObject([{ by: "Codex" }]);
});

test("page writes the page and its data, and prints the database calls", async () => {
  const { exitCode, out } = await run(["page", await saved("right.json", picnicList()), "built"]);
  const { html, files } = JSON.parse(out);
  expect(await Bun.file(html).text()).toContain("<title>Summer plans</title>");
  expect(files.map(({ op, path }: { op: string; path: string }) => `${op} ${path}`)).toContain(
    "set todos/T-003",
  );
  expect(await Bun.file(files.at(-1).file_path).json()).toMatchObject({
    title: "Water the tomatoes",
    steps: { "T-003.1": { text: "Fill the can", done: false, order: 1 } },
  });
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

test.each([
  [["check", "missing.json"], "cannot read missing.json"],
  [["check", await saved("broken.json", "{ not json")], "cannot read broken.json as a list"],
  [
    ["check", "right.json", "other.json"],
    "usage: bun todo-list.ts <command> <list> [<folder> or <how many>]",
  ],
  [["page", "right.json"], "usage: bun todo-list.ts <command> <list> [<folder> or <how many>]"],
  [["tidy"], "usage: bun todo-list.ts <command> <list> [<folder> or <how many>]"],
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
