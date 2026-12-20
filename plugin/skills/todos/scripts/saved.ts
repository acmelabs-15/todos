/**
 * Reads what an agent hands to a command: a list in JSON, a JSON file that was
 * exported from a page, or a page's database as files, with one document in each line.
 */
import { isBackup } from "./backups";
import { isParts, readDocuments } from "./documents";
import type { Parts, Stored } from "./documents";
import { isExport, listFromExport } from "./read-export";

/** Something the agent can fix in its own call, so it gets a message and no stack. */
export class CallError extends Error {
  override name = "CallError";
}

export type SavedDocument = Stored & { version?: number };

/** A page's database as it was saved. `stamp` is `meta/stamp`, which says how up to date the list is (DEC-066). */
export type Database = {
  documents: SavedDocument[];
  backups: SavedDocument[];
  stamp?: SavedDocument;
};

type Input = { value: unknown } | { database: Database };

export async function textOf(path: string) {
  const file = Bun.file(path);
  if (!(await file.exists())) {
    throw new CallError(`cannot read ${path}`);
  }
  return await file.text();
}

function parsed(text: string): { value: unknown } | { error: string } {
  try {
    return { value: JSON.parse(text) };
  } catch (error) {
    return { error: (error as Error).message };
  }
}

const isSaved = (value: unknown): value is SavedDocument & Parts =>
  isParts(value) && typeof value.id === "string" && "data" in value;

async function documentsIn(path: string): Promise<SavedDocument[] | { value: unknown }> {
  const text = await textOf(path);
  const whole = parsed(text);
  if ("value" in whole && !isSaved(whole.value)) {
    return whole;
  }
  const lines = text.split("\n").filter((line) => line.trim());
  return lines.map((line) => {
    const read = parsed(line);
    if ("error" in read) {
      const { error } = "error" in whole ? whole : read;
      throw new CallError(`cannot read ${path} as a list or as saved documents: ${error}`);
    }
    if (!isSaved(read.value) || !isParts(read.value.data)) {
      throw new CallError(`cannot read ${path} as saved documents: a line has no id and data`);
    }
    const { id, data, version } = read.value;
    return { id, data, version };
  });
}

async function readInput(paths: string[]): Promise<Input> {
  const files = await Promise.all(paths.map(documentsIn));
  const list = files.find((file) => !Array.isArray(file));
  if (list && files.length > 1) {
    throw new CallError("name one list, or the saved files of one database");
  }
  if (list && !Array.isArray(list)) {
    return list;
  }
  const saved = files.filter((file) => Array.isArray(file));
  const all = saved.flat();
  // The stamp stands in meta beside the list, and is neither the list nor a to-do. One anywhere else is a wrong to-do.
  // When the list itself is gone, meta holds the stamp alone, so that restore can still bring the list back.
  const meta =
    saved.find((file) => file.some((document) => document.id === "list" && !isBackup(document))) ??
    saved.find((file) => file.length === 1 && file[0]?.id === "stamp");
  const stamp = meta?.find(({ id }) => id === "stamp");
  return {
    database: {
      documents: all.filter((document) => !isBackup(document) && document !== stamp),
      backups: all.filter(isBackup),
      ...(stamp && { stamp }),
    },
  };
}

/** The database of a page, for a command that prepares writes to it. */
export async function readDatabase(paths: string[]): Promise<Database> {
  const input = await readInput(paths);
  if ("value" in input) {
    throw new CallError(`${paths[0]} is a list; save the collections meta, todos and backups`);
  }
  return input.database;
}

/** A list, from whatever holds one. What is missing in a database is said here, because an empty list looks right. */
export async function readList(paths: string[]): Promise<unknown> {
  const input = await readInput(paths);
  if ("value" in input) {
    if (!isExport(input.value)) {
      return input.value;
    }
    if (input.value.isWhole !== true) {
      console.error(`${paths[0]} left some to-dos out, so it can't bring back the whole list`);
    }
    return listFromExport(input.value);
  }
  const { documents } = input.database;
  if (!documents.some(({ id }) => id === "list")) {
    throw new CallError("no file has the document meta/list; save the collections meta and todos");
  }
  if (documents.length === 1) {
    throw new CallError("no file has a to-do; save the collection todos too");
  }
  return readDocuments(documents);
}
