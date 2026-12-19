import { afterEach, beforeEach, describe, expect, jest, mock, setSystemTime, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Change } from "../../../scripts/list";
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
  const changes = createChanges(() => {});
  changes.connect(db);
  return { changes, writes, save: (...made: Change[]) => changes.save(made, todos) };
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
  test("shows at once, and is one write to its to-do with the History row in it", async () => {
    const { changes, writes, save } = page();
    save(invited, urgent);
    expect(changes.waiting()).toEqual([invited, urgent]);
    expect([...changes.saving]).toEqual(["T-001.2.done", "T-001.priority"]);
    await settle();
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
    writes[0]!.answer();
    await settle();
    expect([changes.waiting(), changes.saving.size, changes.hasFailed]).toEqual([[], 0, false]);
  });

  test("waits for the write before it on the same to-do, and not for one on another", async () => {
    const { changes, writes, save } = page();
    save(urgent);
    save({ ...urgent, value: "P3" });
    save({ id: "T-002.1", fact: "done", value: true });
    await settle();
    expect(writes.map(({ path }) => path)).toEqual(["todos/T-001", "todos/T-002"]);
    writes[0]!.answer();
    await settle();
    expect(writes[2]!.data).toMatchObject({ priority: "P3" });
    // The second click still shows while only the first one is saved.
    expect(changes.waiting()).toContainEqual({ ...urgent, value: "P3" });
  });

  test("that was not saved is taken back, and the page says so until the next one", async () => {
    const { changes, writes, save } = page();
    save(urgent);
    await settle();
    writes[0]!.answer(new Error("refused"));
    await settle();
    expect([changes.waiting(), changes.hasFailed]).toEqual([[], true]);
    expect(console.warn).toHaveBeenCalled();
    save(urgent);
    expect(changes.hasFailed).toBe(false);
    await settle();
    expect(writes).toHaveLength(2);
  });

  test("that takes long to save is said to be not saved yet, until it is", async () => {
    const { changes, writes, save } = page();
    save(urgent);
    await settle();
    expect(changes.isSlow).toBe(false);
    jest.advanceTimersByTime(SLOW_MS);
    expect(changes.isSlow).toBe(true);
    writes[0]!.answer();
    await settle();
    expect(changes.isSlow).toBe(false);
  });

  test("about something that is not in the list, or that changes nothing, is not saved", async () => {
    const { changes, writes, save } = page();
    save({ ...urgent, id: "T-999" }, { ...urgent, value: "P1" });
    await settle();
    expect([changes.waiting(), writes]).toEqual([[], []]);
  });
});
