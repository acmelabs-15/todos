#!/usr/bin/env bun
// The commands that an agent runs on a list. Results go to stdout as JSON, messages to stderr.
// Exit 0: right. 1: `check` found problems. 2: a wrong call, a file that can't be read or
// written, or a list with problems.

import { buildPage } from "./build-page";
import { listDocuments, readDocuments } from "./documents";
import type { Stored } from "./documents";
import type { List } from "./list";
import { checkList } from "./list-problems";
import { openBlockersOf, orderOf, workOut } from "./todo-rules";

const USAGE = `usage: bun todo-list.ts <command> <list> [<folder> or <how many>] [<name>]
  check  names everything that breaks the format
  status prints each to-do's status, priority, due date, next step, whether that is free, and open blockers, in the order to do them;
         with a number, only that many, and none that is done
  page   writes the page and its data into <folder>, and prints where they are;
         <name> is who made the list, in the first History entry of each to-do (Claude if left out)
  read   prints a list in JSON from the saved collections meta and todos: bun todo-list.ts read <meta file> <todos file>...
<list> is a list in JSON.`;

/** Something the agent can fix in its own call, so it gets a message and no stack. */
class CallError extends Error {
  override name = "CallError";
}

async function textOf(path: string) {
  const file = Bun.file(path);
  if (!(await file.exists())) {
    throw new CallError(`cannot read ${path}`);
  }
  return await file.text();
}

async function readList(path: string | undefined): Promise<unknown> {
  if (!path) {
    throw new CallError(USAGE);
  }
  const text = await textOf(path);
  try {
    return JSON.parse(text);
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
  if (problems.length) {
    throw new CallError(`${path} has ${problems.length} problem(s); run check first`);
  }
  return list;
}

async function status(path?: string, most?: string) {
  if (most !== undefined && !/^[1-9]\d*$/u.test(most)) {
    throw new CallError(USAGE);
  }
  const list = await readRightList(path);
  const todos = workOut(list.todos);
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const ordered = orderOf(todos).map((id) => {
    const todo = byId.get(id);
    if (!todo) {
      throw new Error(`the order has ${id}, which is not in the list`);
    }
    return todo;
  });
  // The order of a long list says what is next in its first lines, and the rest is a lot to read.
  const shown = most
    ? ordered.filter((todo) => todo.status !== "Done").slice(0, Number(most))
    : ordered;
  print(
    shown.map(({ id, title, nextStep, ...todo }) => ({
      id,
      title,
      status: todo.status,
      priority: todo.priority,
      due: todo.due,
      nextStep: nextStep ? `${nextStep.id} ${nextStep.text}` : "",
      isFree: todo.status !== "Done" && !(nextStep ?? todo).openBlockers.length,
      blockers: [...openBlockersOf({ id, ...todo })],
      suggestion: todo.suggestion,
    })),
  );
  return 0;
}

/** A saved collection has one document in each line, beside its id and its version. */
async function readSaved(path: string): Promise<Stored[]> {
  const text = await textOf(path);
  const lines = text.split("\n").filter((line) => line.trim());
  try {
    return lines.map((line) => {
      const { id, data } = JSON.parse(line) as Stored;
      if (typeof id !== "string" || typeof data !== "object" || data === null) {
        throw new TypeError("a line has no id and data");
      }
      return { id, data };
    });
  } catch (error) {
    throw new CallError(`cannot read ${path} as saved documents: ${(error as Error).message}`);
  }
}

async function read(...paths: string[]) {
  const files = await Promise.all(paths.map(readSaved));
  const documents = files.flat();
  if (!documents.some(({ id }) => id === "list")) {
    throw new CallError("no file has the document meta/list; save the collections meta and todos");
  }
  print(readDocuments(documents));
  return 0;
}

async function page(path?: string, folder?: string, name?: string) {
  if (!folder) {
    throw new CallError(USAGE);
  }
  const list = await readRightList(path);
  const root = folder.startsWith("/") ? folder : `${process.cwd()}/${folder}`;
  const html = `${root}/index.html`;
  await Bun.write(html, await buildPage(list));
  const documents = Object.entries(listDocuments(list, { by: name })).map(([to, data]) => ({
    to,
    data,
    file_path: `${root}/data/${to}.json`,
  }));
  await Promise.all(
    documents.map(({ data, file_path }) => Bun.write(file_path, JSON.stringify(data))),
  );
  print({
    html,
    files: documents.map(({ to, file_path }) => ({ op: "set", path: to, file_path })),
  });
  return 0;
}

type Command = (...args: string[]) => Promise<number>;
/** Each command with the most arguments that it takes. */
const COMMANDS: Record<string, { run: Command; most: number }> = {
  check: { run: check, most: 1 },
  status: { run: status, most: 2 },
  page: { run: page, most: 3 },
  read: { run: read, most: Infinity },
};

try {
  const [name = "", ...args] = Bun.argv.slice(2);
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (!command || !args.length || args.length > command.most) {
    throw new CallError(USAGE);
  }
  process.exitCode = await command.run(...args);
} catch (error) {
  // Anything else is a fault in here, so it keeps its stack.
  console.error(error instanceof CallError ? error.message : error);
  process.exitCode = 2;
}
