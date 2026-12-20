#!/usr/bin/env bun
// The commands that an agent runs on a list. Results go to stdout as JSON, messages to stderr.
// Exit 0: right. 1: `check` found problems, or `restore` can't bring everything back.
// 2: a wrong call, a file that can't be read or written, a list with problems, or a change
// that would break the list or changes nothing.
import { plugin } from "bun";

import { versionOf } from "./backups";
import { buildPage, vendored } from "./build-page";
import { changeList } from "./change-list";
import type { Write } from "./change-list";
import { byTime, listDocuments, readDocuments, withoutBlanks } from "./documents";
import { FORMAT } from "./format";
import { asTodo, isTodoId } from "./list";
import type { List } from "./list";
import { checkList, isTime } from "./list-problems";
import { restoreList } from "./restore-list";
import { CallError, readDatabase, readList, textOf } from "./saved";
import type { Database } from "./saved";
import { openBlockersOf, orderOf, toCheck, workOut } from "./todo-rules";
import { pageFingerprint, stampWrite, upgradeOf } from "./upgrade";
import type { Upgrade } from "./upgrade";

const USAGE = `usage: bun todo-list.ts <command> ...
  check   <list>                                names everything that breaks the format
  status  <list> [<how many>]                   prints each to-do with its facts, its status and what it waits for, in the order to do them;
                                                with a number, only that many, and none that is done
  history <since> <list>                        prints each action after that time, the oldest first
  change  <changes> <folder> <saved>...         prepares the writes for some changes, with their History entries and backups
  restore <folder> <saved>... [<ID>...]         prepares the writes that bring back what is damaged or gone;
                                                with an ID, the version before the one that is there
  export  <csv or json> <folder> <slug of the page> <list> [<ID>...]
                                                writes the file that the page exports, with every to-do or with those
  read    <list>                                prints it as one list in JSON
  page    <list in JSON> <folder> [<name>]      writes the page and the data of a new list; <name> is who made it (Claude if left out)
  upgrade <folder> <saved>...                   says what a list needs before anything else: none, page, documents or skill;
                                                for page and documents it writes the new page and the files for the database
<list> is a list in JSON, a JSON export, or the files of the collections meta and todos.
<saved> are the files of the collections meta, todos and backups.
<changes> is a file in JSON, or - to read it from stdin.`;

const print = (value: unknown) => console.log(JSON.stringify(value));

const isId = (text: string) => text === "list" || isTodoId(text);

/** The files and the IDs among some arguments. */
const apart = (args: string[]) => ({
  files: args.filter((arg) => !isId(arg)),
  ids: args.filter(isId),
});

function need(isRight: unknown): asserts isRight {
  if (!isRight) {
    throw new CallError(USAGE);
  }
}

const inside = (folder: string) => (folder.startsWith("/") ? folder : `${process.cwd()}/${folder}`);

async function writeFile(path: string, text: string) {
  try {
    await Bun.write(path, text);
  } catch (error) {
    throw new CallError(`cannot write ${path}: ${(error as Error).message}`);
  }
}

/** Writes each document into a file, and says what to hand to the database. */
async function writeFiles(folder: string, writes: Write[]) {
  return await Promise.all(
    writes.map(async ({ data, ...write }) => {
      const file_path = `${inside(folder)}/data/${write.path}.json`;
      await writeFile(file_path, JSON.stringify(data));
      return { ...write, file_path };
    }),
  );
}

async function check(...files: string[]) {
  const { problems } = checkList(await readList(files));
  print({ ok: !problems.length, problems });
  return problems.length ? 1 : 0;
}

/** Reads a list that has to be right before anything is made from it. */
async function readRightList(files: string[]): Promise<List> {
  const { list, problems } = checkList(await readList(files));
  if (problems.length) {
    throw new CallError(`${files[0]} has ${problems.length} problem(s); run check first`);
  }
  return list;
}

async function status(...args: string[]) {
  const last = args.at(-1) ?? "";
  const most = /^\d+$/u.test(last) ? Number(last) : undefined;
  const files = most === undefined ? args : args.slice(0, -1);
  need(files.length && most !== 0);
  const list = await readRightList(files);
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
  const shown =
    most === undefined ? ordered : ordered.filter((todo) => todo.status !== "Done").slice(0, most);
  print(
    shown.map((todo) => {
      const {
        id,
        title,
        nextStep,
        openBlockers: _openBlockers,
        history: _history,
        started: _started,
        done: _done,
        steps,
        ...facts
      } = todo;
      return {
        id,
        title,
        status: todo.status,
        isFree: todo.status !== "Done" && !(nextStep ?? todo).openBlockers.length,
        ...withoutBlanks({
          nextStep: nextStep ? `${nextStep.id} ${nextStep.text}` : "",
          waitsFor: [...openBlockersOf(todo)],
          toCheck: toCheck(todos, todo),
          ...facts,
          steps: steps.map(({ id: step, text, done, blockedBy }) => ({
            id: step,
            text,
            done,
            ...withoutBlanks({ blockedBy }),
          })),
        }),
      };
    }),
  );
  return 0;
}

async function history(since = "", ...files: string[]) {
  need(since && files.length);
  if (!isTime(since)) {
    throw new CallError(`${since} is not a time in UTC, such as 2030-03-29T10:30:00Z`);
  }
  const { todos, ...about } = checkList(await readList(files)).list;
  const actions = [asTodo(about), ...todos].flatMap(({ id, title, history: entries }) =>
    entries
      .filter(({ at }) => Date.parse(at) > Date.parse(since))
      .map(({ at, by, changed, ...more }) => ({
        at,
        by,
        id,
        title,
        changed,
        ...withoutBlanks(more),
      })),
  );
  print(byTime(actions).toReversed());
  return 0;
}

/** The page that this release builds for a saved list. */
async function pageFor({ documents }: Database) {
  const { title } = readDocuments(documents);
  return await buildPage({ title: typeof title === "string" ? title : "" });
}

/** The message for a list that is newer than this skill. */
const newerList = (format: number, known: number) =>
  `the list has format ${format}, and this skill knows only up to ${known}; install the newest release of the skill`;

/** What the list needs to be up to date with this release. */
const upgradeFor = async (database: Database) => upgradeOf(database, await pageFingerprint());

/** Nothing changes a list that a newer release made. */
function refuseNewer(result: Upgrade): asserts result is Exclude<Upgrade, { upgrade: "skill" }> {
  if (result.upgrade === "skill") {
    throw new CallError(newerList(result.format, result.known));
  }
}

/** A list that an older release made is brought up to date before anything changes it (DEC-066). */
function needUpToDate(result: Upgrade) {
  refuseNewer(result);
  if (result.upgrade !== "none") {
    throw new CallError(
      "the list isn't up to date with this skill; run upgrade first, and do what it says",
    );
  }
}

const isListGone = ({ documents }: Database) => !documents.some(({ id }) => id === "list");

async function upgrade(folder?: string, ...files: string[]) {
  need(folder && files.length);
  const database = await readDatabase(files);
  if (isListGone(database)) {
    throw new CallError("no file has the document meta/list; save the collections meta and todos");
  }
  const result = await upgradeFor(database);
  refuseNewer(result);
  if (result.upgrade === "none") {
    print(result);
    return 0;
  }
  const htmlFile = `${inside(folder)}/index.html`;
  await writeFile(htmlFile, await pageFor(database));
  print({
    upgrade: result.upgrade,
    html: htmlFile,
    files: await writeFiles(folder, result.writes),
    next: "publish html over the same artifact, then hand the files to the database, the stamp last",
  });
  return 0;
}

async function change(changes?: string, folder?: string, ...files: string[]) {
  need(changes && folder && files.length);
  const text = changes === "-" ? await Bun.stdin.text() : await textOf(changes);
  let given: unknown;
  try {
    given = JSON.parse(text);
  } catch (error) {
    throw new CallError(`the changes are not JSON: ${(error as Error).message}`);
  }
  const database = await readDatabase(files);
  needUpToDate(await upgradeFor(database));
  const { writes, ...said } = changeList(database, given);
  print({ ...said, files: await writeFiles(folder, writes) });
  return 0;
}

/**
 * `upgrade` needs meta/list, so a list that isn't up to date and lost it gets it back
 * first, and nothing else, before the upgrade (DEC-067).
 */
async function restoreListAlone(folder: string, { backups }: Database, ids: string[]) {
  if (ids.length) {
    throw new CallError(
      "the document meta/list is gone and the list isn't up to date: restore without IDs, then run upgrade",
    );
  }
  const listBackups = backups.filter(({ id }) => id === "list");
  if (!listBackups.length) {
    throw new CallError(
      "the document meta/list is gone, and the saved backups have no version of it; repair it by hand with the person",
    );
  }
  const { writes, ...said } = restoreList({ documents: [], backups: listBackups });
  print({
    ...said,
    files: await writeFiles(folder, writes),
    next: "hand the files to the database, then run upgrade, and restore again for what else is damaged",
  });
  return said.cant.length ? 1 : 0;
}

async function restore(folder?: string, ...args: string[]) {
  const { files, ids } = apart(args);
  need(folder && files.length);
  const database = await readDatabase(files);
  const due = await upgradeFor(database);
  refuseNewer(due);
  if (isListGone(database) && due.upgrade !== "none") {
    return await restoreListAlone(folder, database, ids);
  }
  needUpToDate(due);
  const { writes, ...said } = restoreList(database, ids);
  print({ ...said, files: await writeFiles(folder, writes) });
  return said.cant.length ? 1 : 0;
}

async function exportList(format?: string, folder?: string, address?: string, ...args: string[]) {
  const { files, ids } = apart(args);
  need((format === "csv" || format === "json") && folder && address && files.length);
  // An installed skill has no packages, so the page's code gets the ones in vendor/.
  await plugin(vendored);
  const { addressOf, exportFile } = await import("../assets/page/export-file");
  const artifact = addressOf(address);
  if (!artifact.id) {
    throw new CallError(
      `${address} is not the slug of a page, such as 0a1b2c3d-0000-4000-8000-000000000000`,
    );
  }
  const { todos, ...about } = await readRightList(files);
  const unknown = ids.find((id) => !todos.some((todo) => todo.id === id));
  if (unknown) {
    throw new CallError(`${unknown} is not in the list`);
  }
  const chosen = workOut(todos).filter(({ id }) => !ids.length || ids.includes(id));
  const { filename, data } = exportFile(
    {
      about,
      todos: chosen,
      isWhole: chosen.length === todos.length,
      address: artifact,
      at: new Date().toISOString(),
    },
    format,
  );
  const file = `${inside(folder)}/${filename}`;
  await writeFile(file, data);
  print({ file, todos: chosen.length });
  return 0;
}

async function read(...files: string[]) {
  const list = await readList(files);
  const { todos } = list as Partial<List>;
  if (!Array.isArray(todos)) {
    throw new CallError(`${files[0]} is not a list`);
  }
  console.error(`${todos.length} to-do(s)`);
  print(list);
  return 0;
}

async function page(path?: string, folder?: string, name?: string) {
  need(path && folder);
  const list = await readRightList([path]);
  const html = `${inside(folder)}/index.html`;
  await writeFile(html, await buildPage(list));
  const documents = Object.entries(listDocuments(list, { by: name }));
  const writes: Write[] = [
    ...[
      ...documents,
      ...documents.map(
        ([to, data]) => [`backups/${to.split("/")[1]}`, versionOf(data)] as [string, typeof data],
      ),
    ].map(([to, data]): Write => ({ op: "set", path: to, data })),
    // A new list starts up to date (DEC-066).
    stampWrite({ format: FORMAT, page: await pageFingerprint() }),
  ];
  print({ html, files: await writeFiles(folder, writes) });
  return 0;
}

const COMMANDS: Record<string, (...args: string[]) => Promise<number>> = {
  check,
  status,
  history,
  change,
  restore,
  export: exportList,
  read,
  page,
  upgrade,
};

try {
  const [name = "", ...args] = Bun.argv.slice(2);
  const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : undefined;
  if (name === "help") {
    console.log(USAGE);
  } else {
    need(command && args.length);
    process.exitCode = await command(...args);
  }
} catch (error) {
  // Anything else is a fault in here, so it keeps its stack.
  console.error(error instanceof CallError ? error.message : error);
  process.exitCode = 2;
}
