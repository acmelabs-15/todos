#!/usr/bin/env bun
// The commands an agent runs on a list. Results go to stdout as JSON, messages to stderr.
import type { List } from "./list";
import { buildDoc } from "./build-doc";
import { findProblems } from "./list-problems";
import { readDoc } from "./read-doc";

const USAGE = `usage: bun todo-list.ts <command> <list>
  check  names everything that breaks the format
  read   prints the list as JSON
  doc    prints the doc, ready for the Claude Docs batch call
<list> is a list in JSON, or a doc that Claude Docs exported in markdown (.md)`;

/** Something the agent can fix in its own call, so it gets a message and no stack. */
class CallError extends Error {}

async function readList(path: string | undefined): Promise<Partial<List>> {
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

const print = (value: unknown) => console.log(JSON.stringify(value, null, 2));

async function check([path]: string[]) {
  const problems = findProblems(await readList(path));
  print({ ok: !problems.length, problems });
  return problems.length ? 1 : 0;
}

/** Reads a list that has to be right before anything is built from it. */
async function readRightList(path: string | undefined): Promise<List> {
  const list = await readList(path);
  const problems = findProblems(list);
  if (problems.length) throw new CallError(`${path} has ${problems.length} problem(s); run check first`);
  return list as List;
}

async function read([path]: string[]) {
  print(await readList(path));
  return 0;
}

async function doc([path]: string[]) {
  print(await buildDoc(await readRightList(path)));
  return 0;
}

const commands: Record<string, (args: string[]) => Promise<number>> = { check, read, doc };

try {
  const [name = "", ...args] = Bun.argv.slice(2);
  if (!Object.hasOwn(commands, name)) throw new CallError(USAGE);
  process.exitCode = await commands[name]!(args);
} catch (error) {
  if (!(error instanceof CallError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
