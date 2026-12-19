import { afterEach, beforeEach, describe, expect, jest, mock, setSystemTime, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Change, HistoryRow } from "../../../scripts/list";
import { createChanges, SLOW_MS } from "../changes";
import type { Database } from "../claude";

const NOW = "2030-06-01T09:00:00.000Z";
const { todos } = picnicList();
const invited: Change = { id: "T-001.2", fact: "done", value: true };
const urgent: Change = { id: "T-001", fact: "priority", value: "P0" };

/** A page whose writes wait until `answer`. */
function page() {
  const writes: { path: string; data: object; answer: (error?: Error) => void }[] = [];
  const db = {
    doc: (path: string) => ({
      update(data: object) {
        const { promise, resolve, reject } = Promise.withResolvers<unknown>();
        writes.push({
          path,
          data,
          answer: (error) => (error ? reject(error) : resolve(null)),
        });
        return promise;
      },
    }),
  } as unknown as Database;
  const saved = mock<(rows: HistoryRow[]) => void>(() => {});
  const changes = createChanges({ changed: () => {}, saved });
  changes.connect(db);
  return { changes, saved, writes, save: (...made: Change[]) => changes.save(made, todos) };
}

/** Lets everything run that only waits for a promise. */
async function settle() {
  for (let turn = 0; turn < 10; turn += 1) {
    await Promise.resolve();
  }
}

const { warn } = console;
beforeEach(() => {
  jest.useFakeTimers();
  setSystemTime(new Date(NOW));
  console.warn = mock(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  setSystemTime();
  console.warn = warn;
});

describe("a change", () => {
  test("is one write to its to-do with the History row in it, and nothing else", async () => {
    const { changes, saved, writes, save } = page();
    save(invited, urgent);
    expect([...changes.saving]).toEqual(["T-001.2.done", "T-001.priority"]);
    expect(writes.map(({ path, data }) => ({ path, data }))).toEqual([
      {
        path: "todos/T-001",
        data: {
          steps: { "T-001.2": { done: true } },
          priority: "P0",
          history: {
            [NOW]: [
              { id: "T-001.2", change: "Checked" },
              { id: "T-001", change: "Priority: P1 → P0" },
            ],
          },
        },
      },
    ]);
    expect(saved).not.toHaveBeenCalled();
    writes[0]!.answer();
    await settle();
    expect([changes.saving.size, changes.hasFailed]).toEqual([0, false]);
    expect(saved.mock.calls).toEqual([
      [
        [
          { at: NOW, id: "T-001.2", change: "Checked" },
          { at: NOW, id: "T-001", change: "Priority: P1 → P0" },
        ],
      ],
    ]);
  });

  test("goes to the database in the order it was made, and is being saved until the last one is", async () => {
    const { changes, writes, save } = page();
    save(urgent);
    save({ ...urgent, value: "P3" });
    expect(writes.map(({ data }) => data)).toMatchObject([{ priority: "P0" }, { priority: "P3" }]);
    writes[0]!.answer();
    await settle();
    expect([...changes.saving]).toEqual(["T-001.priority"]);
    writes[1]!.answer();
    await settle();
    expect(changes.saving.size).toBe(0);
  });

  test("that was refused is said to be not saved until the next one, and nobody is told of it", async () => {
    const { changes, saved, writes, save } = page();
    save(urgent);
    writes[0]!.answer(new Error("refused"));
    await settle();
    expect([changes.saving.size, changes.hasFailed]).toEqual([0, true]);
    expect(console.warn).toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    save(urgent);
    expect(changes.hasFailed).toBe(false);
  });

  test("that takes long to save is said to be not saved yet, until it is", async () => {
    const { changes, writes, save } = page();
    save(urgent);
    expect(changes.isSlow).toBe(false);
    jest.advanceTimersByTime(SLOW_MS);
    expect(changes.isSlow).toBe(true);
    writes[0]!.answer();
    await settle();
    expect(changes.isSlow).toBe(false);
  });

  test("about something that is not in the list, or that changes nothing, is not saved", () => {
    const { changes, writes, save } = page();
    save({ ...urgent, id: "T-999" }, { ...urgent, value: "P1" });
    expect([changes.saving.size, writes]).toEqual([0, []]);
  });
});
