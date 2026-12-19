import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { picnicList } from "./lists";

const script = join(import.meta.dir, "../skills/todo/scripts/todo-list");

function run(command: string[]) {
  const { exitCode, stdout, stderr } = Bun.spawnSync(command);
  return { exitCode, out: stdout.toString(), err: stderr.toString() };
}

function saved(content: unknown) {
  const path = join(mkdtempSync(join(tmpdir(), "todo-")), "list.json");
  writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
  return path;
}

test.each([
  ["Bun", ["bun", `${script}.mjs`]],
  ["Node", ["node", `${script}.mjs`]],
  ["the shell script", ["bash", `${script}.sh`]],
])("check runs with %s and passes a right list", (_, command) => {
  const { exitCode, out } = run([...command, "check", saved(picnicList())]);
  expect(JSON.parse(out)).toEqual({ ok: true, problems: [] });
  expect(exitCode).toBe(0);
});

test("check prints each problem and fails", () => {
  const list = picnicList();
  list.todos[1].priority = "High";
  const { exitCode, out } = run(["bash", `${script}.sh`, "check", saved(list)]);
  expect(JSON.parse(out).problems).toEqual([{ id: "T-002", problem: "priority is High; use P0, P1, P2, P3" }]);
  expect(exitCode).toBe(1);
});

test.each([
  [["check", "/no/such/list.json"], "cannot read /no/such/list.json"],
  [["check", saved("{ not json")], "is not JSON"],
  [["tidy"], "usage: todo-list.sh check <list.json>"],
])("says what went wrong for %p", (args, message) => {
  const { exitCode, out, err } = run(["bash", `${script}.sh`, ...args]);
  expect(err).toContain(message);
  expect(out).toBe("");
  expect(exitCode).toBe(2);
});
