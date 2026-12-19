#!/usr/bin/env bun
// The commands an agent runs on a list. Results go to stdout as JSON, messages to stderr.
import type { List } from "./list";
import { buildDoc } from "./build-doc";
import { checkList } from "./list-problems";
import { readDoc } from "./read-doc";
import { orderOf, workOut } from "./todo-rules";

const USAGE = `usage: bun todo-list.ts <command> <list>
  check  names everything that breaks the format
  state  prints each to-do's status, next step and open blockers, in the order to do them
  read   prints the list as JSON
  doc    prints the doc, ready for the Claude Docs batch call
<list> is a list in JSON, or a doc that Claude Docs exported in markdown (.md)`;

/** Something the agent can fix in its own call, so it gets a message and no stack. */
class CallError extends Error {}

async function readList(path: string | undefined): Promise<unknown> {
  if (!path) throw new CallError(USAGE);
  const file = Bun.file(path);
  if (!(await file.exists())) throw new CallError(`cannot read ${path}`);
  const text = await file.text();
  try {
    return path.endsWith(".md") ? readDoc(text) : JSON.parse(text);
  } catch (error) {
    throw new CallError(`cannot read ${path} as a list: ${(error as Error).message}`);
  }
}

const print = (value: unknown) => console.log(JSON.stringify(value));

async function check(path?: string) {
  const { problems } = checkList(await readList(path));
  print({ ok: !problems.length, problems });
  return problems.length ? 1 : 0;
}

/** Reads a list that has to be right before anything is made from it. */
async function readRightList(path?: string): Promise<List> {
  const { list, problems } = checkList(await readList(path));
  if (problems.length) throw new CallError(`${path} has ${problems.length} problem(s); run check first`);
  return list;
}

async function state(path?: string) {
  const todos = workOut((await readRightList(path)).todos);
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  print(
    orderOf(todos).map((id) => {
      const { title, status, nextStep } = byId.get(id)!;
      return { id, title, status, nextStep: nextStep ? `${nextStep.id} ${nextStep.text}` : "", blockers: nextStep?.openBlockers ?? [] };
    }),
  );
  return 0;
}

async function read(path?: string) {
  print(await readList(path));
  return 0;
}

async function doc(path?: string) {
  print(await buildDoc(await readRightList(path)));
  return 0;
}

const commands: Record<string, (path?: string) => Promise<number>> = { check, state, read, doc };

try {
  const [name = "", path, ...more] = Bun.argv.slice(2);
  if (!Object.hasOwn(commands, name) || more.length) throw new CallError(USAGE);
  process.exitCode = await commands[name]!(path);
} catch (error) {
  if (!(error instanceof CallError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
