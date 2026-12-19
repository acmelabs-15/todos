import { expect, test } from "bun:test";

import { $ } from "bun";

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

test("every command also takes an exported doc", async () => {
  const exported = `${import.meta.dir}/fixtures/exported-doc.md`;
  expect((await run(["check", exported])).exitCode).toBe(0);
  expect(JSON.parse((await run(["read", exported])).out).title).toBe("Spring projects");
});

test("doc prints the call that creates the doc", async () => {
  const { exitCode, out } = await run(["doc", await saved("right.json", picnicList())]);
  expect(JSON.parse(out).doc.markdown).toStartWith("# Summer plans\n");
  expect(exitCode).toBe(0);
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
      status: "To do",
      priority: "P2",
      due: "",
      nextStep: "T-002.1 Order one online",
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
      blockers: ["T-002"],
      suggestion: "",
    },
    {
      id: "T-001",
      title: "Plan the picnic",
      status: "In progress",
      priority: "P1",
      due: "2030-06-01",
      nextStep: "T-001.2 Invite two friends",
      blockers: [],
      suggestion: "",
    },
  ]);
  expect(exitCode).toBe(0);
});

test("doc builds a list that leaves out parts with no value", async () => {
  const list = picnicList();
  const noValue = (value: unknown) => value === "" || (Array.isArray(value) && !value.length);
  const short = {
    ...list,
    todos: list.todos.map((todo) =>
      Object.fromEntries(Object.entries(todo).filter(([, value]) => !noValue(value))),
    ),
  };
  const { exitCode, out } = await run(["doc", await saved("short.json", short)]);
  expect(JSON.parse(out).doc.markdown).toContain("### T-003: Water the tomatoes");
  expect(exitCode).toBe(0);
});

test("page writes the page and its data, and prints the database calls", async () => {
  const { exitCode, out } = await run(["page", await saved("right.json", picnicList()), "built"]);
  const { html, files } = JSON.parse(out);
  expect(await Bun.file(html).text()).toContain("<title>Summer plans</title>");
  expect(files.map(({ op, path }: { op: string; path: string }) => `${op} ${path}`)).toContain(
    "set todos/T-003",
  );
  expect(await Bun.file(files.at(-1).file_path).json()).toEqual(picnicList().todos[2]);
  expect(exitCode).toBe(0);
});

test("page says that a list without its doc's address makes a page without a link to it", async () => {
  const withDoc = { ...picnicList(), docUrl: "https://claude.ai/artifact/doc" };
  expect((await run(["page", await saved("right.json", picnicList()), "built"])).err).toContain(
    "The list has no docUrl",
  );
  expect((await run(["page", await saved("linked.json", withDoc), "built"])).err).toBe("");
});

test("sync prints the sync task once both artifacts exist", async () => {
  expect((await run(["sync", await saved("right.json", picnicList())])).err).toContain(
    "right.json needs a docUrl and a pageUrl",
  );
  const list = {
    ...picnicList(),
    docUrl: "https://claude.ai/artifact/doc",
    pageUrl: "https://claude.ai/artifact/page",
  };
  expect(JSON.parse((await run(["sync", await saved("paired.json", list)])).out).name).toBe(
    "To-do sync: Summer plans",
  );
});

test("doc refuses a list with problems", async () => {
  const { exitCode, out, err } = await run([
    "doc",
    await saved("wrong.json", { ...picnicList(), categories: ["Home"] }),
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
