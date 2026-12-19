#!/usr/bin/env bun
// The commands an agent runs on a list. Results go to stdout as JSON, messages to stderr.
import type { List } from "./list";
import { findProblems } from "./list-problems";

const USAGE = "usage: bun todo-list.ts check <list.json>";

/** Something the agent can fix in its own call, so it gets a message and no stack. */
class CallError extends Error {}

async function readList(path: string | undefined): Promise<Partial<List>> {
  if (!path) throw new CallError(USAGE);
  const file = Bun.file(path);
  if (!(await file.exists())) throw new CallError(`cannot read ${path}`);
  return file.json().catch((error: Error) => {
    throw new CallError(`${path} is not JSON: ${error.message}`);
  });
}

async function check([path]: string[]) {
  const problems = findProblems(await readList(path));
  console.log(JSON.stringify({ ok: !problems.length, problems }, null, 2));
  return problems.length ? 1 : 0;
}

const commands: Record<string, (args: string[]) => Promise<number>> = { check };

try {
  const [name = "", ...args] = Bun.argv.slice(2);
  if (!Object.hasOwn(commands, name)) throw new CallError(USAGE);
  process.exitCode = await commands[name]!(args);
} catch (error) {
  if (!(error instanceof CallError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
