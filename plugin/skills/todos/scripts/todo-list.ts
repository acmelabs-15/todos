#!/usr/bin/env bun
import { buildDoc } from "./build-doc";
import { buildPage, pageDocuments } from "./build-page";
import { buildSyncTask } from "./build-sync-task";
// The commands an agent runs on a list. Results go to stdout as JSON, messages to stderr.
import type { List } from "./list";
import { checkList } from "./list-problems";
import { readDoc } from "./read-doc";
import { orderOf, workOut } from "./todo-rules";

const USAGE = `usage: bun todo-list.ts <command> <list> [<folder> or <how many>]
  check  names everything that breaks the format
  status prints each to-do's status, priority, due date, next step and open blockers, in the order to do them;
         with a number, only that many, and none that is done
  read   prints the list as JSON
  doc    prints the doc, ready for the Claude Docs batch call
  page   writes the page and its data into <folder>, and prints where they are
  sync   prints the name and the prompt of the list's sync task
<list> is a list in JSON, or a doc that Claude Docs exported in markdown (.md).
An exported doc does not hold its own address: page and sync need it as docUrl in a list in JSON.`;

/** Something the agent can fix in its own call, so it gets a message and no stack. */
class CallError extends Error {
  override name = "CallError";
}

async function readList(path: string | undefined): Promise<unknown> {
  if (!path) {
    throw new CallError(USAGE);
  }
  const file = Bun.file(path);
  if (!(await file.exists())) {
    throw new CallError(`cannot read ${path}`);
  }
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
      blockers: nextStep?.openBlockers ?? todo.openBlockers,
      suggestion: todo.suggestion,
    })),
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

async function page(path?: string, folder?: string) {
  if (!folder) {
    throw new CallError(USAGE);
  }
  const list = await readRightList(path);
  const root = folder.startsWith("/") ? folder : `${process.cwd()}/${folder}`;
  const html = `${root}/index.html`;
  if (!list.docUrl) {
    console.error(
      "The list has no docUrl, so this page has no link to its doc. Build it again once the doc exists.",
    );
  }
  await Bun.write(html, await buildPage(list));
  const documents = Object.entries(pageDocuments(list)).map(([name, data]) => ({
    name,
    data,
    file_path: `${root}/data/${name}.json`,
  }));
  await Promise.all(
    documents.map(({ data, file_path }) => Bun.write(file_path, JSON.stringify(data))),
  );
  print({
    html,
    files: documents.map(({ name, file_path }) => ({ op: "set", path: name, file_path })),
  });
  return 0;
}

async function sync(path?: string) {
  const list = await readRightList(path);
  if (!list.docUrl || !list.pageUrl) {
    throw new CallError(`${path} needs a docUrl and a pageUrl; the sync task names both`);
  }
  print(buildSyncTask(list));
  return 0;
}

type Command = (path?: string, extra?: string) => Promise<number>;
const commands = new Map<string, Command>(Object.entries({ check, status, read, doc, page, sync }));

try {
  const [name = "", path, extra, ...more] = Bun.argv.slice(2);
  const command = commands.get(name);
  if (!command || more.length || (extra && !["page", "status"].includes(name))) {
    throw new CallError(USAGE);
  }
  process.exitCode = await command(path, extra);
} catch (error) {
  if (!(error instanceof CallError)) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = 2;
}
