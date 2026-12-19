import { $ } from "bun";
import { expect, test } from "bun:test";
import { picnicList } from "./lists";

const skill = `${import.meta.dir}/../skills/todo`;
const folder = (await $`mktemp -d`.text()).trim();

async function run(args: string[], script = `${skill}/scripts/todo-list.ts`) {
  const { exitCode, stdout, stderr } = await $`bun ${script} ${args}`.cwd(folder).nothrow().quiet();
  return { exitCode, out: stdout.toString(), err: stderr.toString() };
}

async function saved(name: string, content: unknown) {
  await Bun.write(`${folder}/${name}`, typeof content === "string" ? content : JSON.stringify(content));
  return name;
}

test("check passes a right list", async () => {
  const { exitCode, out } = await run(["check", await saved("right.json", picnicList())]);
  expect(JSON.parse(out)).toEqual({ ok: true, problems: [] });
  expect(exitCode).toBe(0);
});

test("check runs from an installed copy of the skill, outside this repository", async () => {
  await $`cp -R ${skill} ${folder}/installed`;
  const { exitCode } = await run(["check", await saved("right.json", picnicList())], `${folder}/installed/scripts/todo-list.ts`);
  expect(exitCode).toBe(0);
});

test("check prints each problem and fails", async () => {
  const list = picnicList();
  list.todos[1]!.priority = "High" as never;
  const { exitCode, out } = await run(["check", await saved("wrong.json", list)]);
  expect(JSON.parse(out).problems).toEqual([{ id: "T-002", problem: "priority is High; use P0, P1, P2, P3" }]);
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

test("doc refuses a list with problems", async () => {
  const { exitCode, out, err } = await run(["doc", await saved("wrong.json", { ...picnicList(), categories: ["Home"] })]);
  expect(err).toContain("wrong.json has 1 problem(s); run check first");
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});

test.each([
  [["check", "missing.json"], "cannot read missing.json"],
  [["check", await saved("broken.json", "{ not json")], "cannot read broken.json as a list"],
  [["tidy"], "usage: bun todo-list.ts <command> <list>"],
])("says what went wrong for %p", async (args, message) => {
  const { exitCode, out, err } = await run(args);
  expect(err).toContain(message);
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});
