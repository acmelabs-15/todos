import { afterEach, beforeEach, describe, expect, jest, mock, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { versionOf, versionsIn } from "../../../scripts/backups";
import { listDocuments, merge } from "../../../scripts/documents";
import type { Parts } from "../../../scripts/documents";
import { createBackups, LATER_MS } from "../backups";
import type { Database } from "../claude";

/** A page with the picnic list, and its database of backups. `refuse` says which error a write gets. */
function page(backups = new Map<string, Parts>(), refuse: (id: string) => string = () => "") {
  const documents = new Map(
    Object.entries(listDocuments(picnicList())).map(([path, data]) => [path.split("/")[1]!, data]),
  );
  const writes: string[] = [];
  const held = { documents, damaged: [] as string[] };
  const write = (op: string, path: string, data: object) => {
    const id = path.replace("backups/", "");
    writes.push(`${op} ${id}`);
    const code = refuse(id) || (op === "update" && !backups.has(id) ? "invalid_argument" : "");
    if (code) {
      return Promise.reject(Object.assign(new Error(code), { code }));
    }
    backups.set(id, op === "set" ? (data as Parts) : merge(backups.get(id)!, data as Parts));
    return Promise.resolve();
  };
  const db = {
    doc: (path: string) => ({
      update: (data: object) => write("update", path, data),
      set: (data: object) => write("set", path, data),
    }),
    collection: () => ({
      get: () =>
        Promise.resolve({ docs: [...backups].map(([id, data]) => ({ id, data: () => data })) }),
    }),
  } as unknown as Database;
  const made = createBackups(() => held);
  made.connect(db);
  return { made, held, backups, writes };
}

/** Does what a person does, and what the database says then. */
function change({ documents }: { documents: Map<string, Parts> }, id: string, at: string) {
  const changed = merge(documents.get(id)!, {
    due: at.slice(0, 10),
    history: { [at]: { by: "person" } },
  });
  documents.set(id, changed);
  return changed;
}

async function settle() {
  for (let turn = 0; turn < 60; turn += 1) {
    await Promise.resolve();
  }
}

const { warn } = console;
beforeEach(() => {
  jest.useFakeTimers();
  console.warn = mock(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  console.warn = warn;
});

describe("a change of a person", () => {
  test("is backed up as the database has it then", async () => {
    const { made, held, backups } = page();
    const first = change(held, "T-001", "2030-01-01T00:00:00Z");
    await made.save("T-001");
    const second = change(held, "T-001", "2030-01-02T00:00:00Z");
    await made.save("T-001");
    expect(versionsIn(backups.get("T-001"))).toEqual([second, first]);
  });
  test("is not backed up while its to-do is damaged", async () => {
    const { made, held, writes } = page();
    held.damaged = ["T-001"];
    await made.save("T-001");
    expect(writes).toEqual([]);
  });
  test("is tried once more as a whole when the older versions are in the way, and not when the database can't be reached", async () => {
    const { made, writes } = page(undefined, () => "unavailable");
    await made.save("T-001");
    expect(writes).toEqual(["update T-001"]);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });
});

describe("when the page opens", () => {
  test("it makes the backups that are missing, after a while", async () => {
    const { documents } = page().held;
    const { backups, writes } = page(
      new Map(["T-001", "list"].map((id) => [id, versionOf(documents.get(id)!)])),
    );
    await settle();
    expect(writes).toEqual([]);
    jest.advanceTimersByTime(LATER_MS);
    await settle();
    expect(writes).toEqual(["update T-002", "set T-002", "update T-003", "set T-003"]);
    expect([...backups.keys()].toSorted()).toEqual(["T-001", "T-002", "T-003", "list"]);
  });
  test("it stops trying for somebody who can only look at the list", async () => {
    const { made, writes } = page(undefined, () => "invalid_argument");
    jest.advanceTimersByTime(LATER_MS);
    await settle();
    await made.save("T-003");
    expect(writes).toEqual(["update T-001", "set T-001"]);
  });
  test("somebody who may not write for the whole list still backs up to-dos", async () => {
    const { made, writes } = page(undefined, (id) => (id === "list" ? "invalid_argument" : ""));
    jest.advanceTimersByTime(LATER_MS);
    await settle();
    await made.save("T-003");
    expect(writes.at(-1)).toBe("update T-003");
  });
});
