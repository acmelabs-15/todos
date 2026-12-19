import { describe, expect, mock, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Change } from "../../../scripts/list";
import { createChanges } from "../changes";
import type { Connectors, Database } from "../claude";

const START = Date.parse("2030-06-01T09:00:00.000Z");
const list = { syncTaskId: "trig_123", syncedAt: "2030-06-01T08:00:00.000Z" };
const done: Change = { id: "T-001.1", fact: "done", value: true };
const { todos } = picnicList();
const inDoc = todos[0]!.steps[0]!.done;
const other: Change = { ...done, value: !inDoc };
const same: Change = { ...done, value: inDoc };

/** A page that stands still in time until `pass`, with a database and a connector that can refuse. */
async function page({ refuses = "", connector = true } = {}) {
  const written = new Map<string, object>();
  const order: string[] = [];
  const calls: object[] = [];
  let now = START;
  const db: Database = {
    doc: (path) => ({
      get: async () => ({
        id: path,
        exists: written.has(path),
        data: () => ({ ...written.get(path) }),
      }),
      async set(data) {
        if (refuses === "write") {
          throw new Error("refused");
        }
        order.push(`set ${path}`);
        written.set(path, data);
      },
      async delete() {
        order.push(`delete ${path}`);
        written.delete(path);
      },
      onSnapshot: () => () => {},
    }),
    collection: () => ({ onSnapshot: () => () => {} }),
  };
  const mcp: Connectors = {
    async callTool(...call) {
      if (refuses === "run") {
        throw new Error("refused");
      }
      calls.push(call);
    },
  };
  Object.assign(globalThis, { window: { claude: { use: async () => (connector ? mcp : null) } } });
  const changes = createChanges(
    () => {},
    () => now,
  );
  await changes.connect(db);
  return {
    changes,
    written,
    order,
    calls,
    save: (...made: Change[]) => changes.save(made, { todos, list }),
    pass: (ms: number) => {
      now += ms;
    },
    settle: () => Bun.sleep(1),
  };
}

describe("a change", () => {
  test("waits for a sync run at once, and is saved under its fact", async () => {
    const { changes, written, save, settle } = await page();
    save(other);
    expect(changes.waiting()).toEqual([{ ...other, at: "2030-06-01T09:00:00.000Z" }]);
    expect([...changes.saving]).toEqual(["T-001.1.done"]);
    await settle();
    expect(written.get("changes/T-001.1.done")).toMatchObject(other);
    expect(changes.saving.size).toBe(0);
  });
  test("is gone when it is taken back before a run, in the order of the clicks", async () => {
    const { changes, written, order, save, settle } = await page();
    save(other);
    save(same);
    await settle();
    expect(order).toEqual(["set changes/T-001.1.done", "delete changes/T-001.1.done"]);
    expect([changes.waiting(), written.size]).toEqual([[], 0]);
  });
  test("about something that is not in the list is left out", async () => {
    const { changes, save } = await page();
    save({ ...done, id: "T-999" });
    expect(changes.waiting()).toEqual([]);
  });
  test("that can't be saved is not shown as made, and the page says so", async () => {
    const { changes, save, settle } = await page({ refuses: "write" });
    save(other);
    await settle();
    expect([changes.waiting(), changes.saveFailed, changes.saving.size]).toEqual([[], true, 0]);
  });
});

describe("a sync run", () => {
  test("starts the list's own task and nothing else, and the database knows when", async () => {
    const { changes, written, calls, save, settle } = await page();
    save(other);
    await settle();
    await changes.startRun(list);
    expect(calls).toEqual([["Claude Code Remote", "fire_trigger", { trigger_id: "trig_123" }]]);
    expect(written.get("meta/sync")).toEqual({ startedAt: "2030-06-01T09:00:00.000Z" });
    expect(changes.state(list).name).toBe("syncing");
  });
  test("does not start without a change, without a task, or while a change is being saved", async () => {
    const { changes, calls, save, settle } = await page();
    await changes.startRun(list);
    save(other);
    await changes.startRun(list);
    await settle();
    await changes.startRun({ ...list, syncTaskId: "" });
    expect(calls).toEqual([]);
  });
  test.each([{ refuses: "run" }, { connector: false }])(
    "that can't start leaves the changes waiting for the person: %p",
    async (trouble) => {
      const warn = mock(() => {});
      console.warn = warn;
      const { changes, save, settle } = await page(trouble);
      save(other);
      await settle();
      await changes.startRun(list);
      expect(changes.state(list).name).toBe("stuck");
      expect(changes.waiting()).toHaveLength(1);
      expect(warn).toHaveBeenCalled();
    },
  );
  test("may have seen a change, so that taking it back is a change too", async () => {
    const { changes, save, pass, settle } = await page();
    save(other);
    await settle();
    await changes.startRun(list);
    pass(1000);
    save(same);
    expect(changes.waiting()).toEqual([{ ...same, at: "2030-06-01T09:00:01.000Z" }]);
  });
});
