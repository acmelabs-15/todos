import { afterEach, beforeEach, expect, mock, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { FORMAT } from "../../../scripts/format";
import { createChanges } from "../changes";
import type { Database } from "../claude";
import { canWrite, guarded, isNewer } from "../newer";

/** A database that counts what reaches it. */
function counting() {
  const reached: string[] = [];
  const db = {
    doc: (path: string) => ({
      update: () => {
        reached.push(`update ${path}`);
        return Promise.resolve();
      },
      set: () => {
        reached.push(`set ${path}`);
        return Promise.resolve();
      },
      onSnapshot: () => () => {},
    }),
    collection: () => ({
      get: () => Promise.resolve({ docs: [] }),
      onSnapshot: () => () => {},
    }),
  } as unknown as Database;
  return { db, reached };
}

const { warn } = console;
beforeEach(() => {
  console.warn = mock(() => {});
});
afterEach(() => {
  console.warn = warn;
});

test("a list is newer than the page only when its format is higher than the page knows", () => {
  expect(isNewer(FORMAT)).toBe(false);
  expect(isNewer(FORMAT - 1)).toBe(false);
  expect(isNewer(FORMAT + 1)).toBe(true);
  expect(isNewer()).toBe(false);
});

test("the page writes only once it knows the format, and only to a list that isn't newer", () => {
  expect(canWrite()).toBe(false);
  expect(canWrite(FORMAT)).toBe(true);
  expect(canWrite(FORMAT + 1)).toBe(false);
});

test("the guarded database refuses every write while the list is newer, and lets reads through", async () => {
  const { db, reached } = counting();
  let writable = false;
  const guard = guarded(db, () => writable);
  await expect(guard.doc("todos/T-001").update({ title: "Plan the picnic" })).rejects.toThrow(
    "newer release",
  );
  await expect(guard.doc("backups/T-001").set({})).rejects.toThrow("newer release");
  expect(reached).toEqual([]);
  expect(
    typeof guard.doc("meta/list").onSnapshot(
      () => {},
      () => {},
    ),
  ).toBe("function");
  expect(await guard.collection("backups").get()).toEqual({ docs: [] });

  writable = true;
  await guard.doc("todos/T-001").update({ title: "Plan the picnic" });
  expect(reached).toEqual(["update todos/T-001"]);
});

test("an action on a newer list writes nothing, and says that it was not saved", async () => {
  const { db, reached } = counting();
  const changes = createChanges(
    () => {},
    () => {},
  );
  changes.connect(guarded(db, () => false));
  const { saved } = changes.save(
    [{ id: "T-001", fact: "priority", value: "P0" }],
    picnicList().todos,
  );
  expect(await saved).toBe(false);
  expect(reached).toEqual([]);
});
