import { describe, expect, test } from "bun:test";

import { entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Entry } from "../../../scripts/list";
import { createNote, noteOf } from "../note";

/** What the room lets a page say about its viewer. */
const MOST_BYTES = 4096;

/** The invented list, in which people did only this. */
function listWith(...histories: Entry[][]) {
  const { todos } = picnicList();
  for (const [index, todo] of todos.entries()) {
    todo.history = histories[index] ?? [];
  }
  return todos;
}
const minute = (count: number) => new Date(Date.UTC(2030, 5, 1) + count * 60_000).toISOString();

describe("the note for Claude", () => {
  test("has every action since the last message, newest first, with the old and the new values", () => {
    const todos = listWith(
      [
        entry("2025-06-01T09:07:00Z", {
          "T-001.2": { done: [false, true] },
          "T-001": { due: ["2030-06-01", ""] },
        }),
        entry("2025-06-01T09:00:00Z", { "T-001.1": { done: [false, true] } }),
      ],
      [entry("2025-06-01T09:05:00Z", { "T-002": { priority: ["P1", "P0"] } })],
    );
    expect(noteOf(todos, "T-002")).toMatchObject({
      open: "T-002",
      did: [
        {
          at: "2025-06-01T09:07:00Z",
          todo: "T-001",
          title: "Plan the picnic",
          did: 'T-001.2 done: false → true; T-001 due: "2030-06-01" → ""',
        },
        { at: "2025-06-01T09:05:00Z", todo: "T-002", did: 'T-002 priority: "P1" → "P0"' },
        { at: "2025-06-01T09:00:00Z", todo: "T-001", did: "T-001.1 done: false → true" },
      ],
      older: 0,
    });
    expect(noteOf(todos, "").open).toBeNull();
  });

  test("says what an action took back, and where one started", () => {
    const more = { because: "T-001", reverts: "2025-06-01T08:00:00Z" };
    const todos = listWith([], [entry(minute(1), { "T-002": { started: [true, false] } }, more)]);
    expect(noteOf(todos, "").did).toMatchObject([more]);
  });

  test("leaves out what Claude did itself", () => {
    const todos = listWith([entry(minute(1), { "T-001": { due: ["", "x"] } }, { by: "Claude" })]);
    expect(noteOf(todos, "")).toMatchObject({ did: [], older: 0 });
  });

  test("counts the actions that don't fit, so that Claude knows to read them", () => {
    const many = Array.from({ length: 60 }, (_, index) =>
      entry(minute(60 - index), { "T-001.1": { done: [false, true] } }),
    );
    const { did, older } = noteOf(listWith(many), "");
    expect(did.length).toBeGreaterThan(15);
    expect(did.length + older).toBe(60);
    expect(did[0]!.at).toBe(minute(60));
  });

  test("is small enough to be sent, and cuts a long text and not the new value", () => {
    const long = "Somewhere with shade.\n".repeat(200);
    const many = Array.from({ length: 40 }, (_, index) =>
      entry(minute(40 - index), { "T-001": { details: [long, `${index} ${long}`] } }),
    );
    const note = noteOf(listWith(many), "T-001");
    expect(Buffer.byteLength(JSON.stringify(note))).toBeLessThan(MOST_BYTES);
    expect(note.did[0]!.did).toContain('… → "0 Somewhere');
    expect(note.did[0]!.did).not.toMatch(/\p{C}/u);
  });

  test("is sent when the list or the open to-do is another one, and not again for the same", () => {
    const said: unknown[] = [];
    const note = createNote();
    note.connect({
      async presence(patch) {
        said.push(structuredClone(patch));
      },
    });
    const todos = listWith([entry(minute(1), { "T-001.1": { done: [false, true] } })]);
    note.update(todos, "");
    note.update(todos, "");
    note.update(structuredClone(todos), "");
    expect(said).toHaveLength(1);
    note.update(todos, "T-001");
    expect(said).toHaveLength(2);
  });

  test("keeps each text under what the room takes, also for an action with many steps", () => {
    const changed = Object.fromEntries(
      Array.from({ length: 120 }, (_, index) => [`T-001.${index + 1}`, { done: [false, true] }]),
    ) as Entry["changed"];
    const { did } = noteOf(
      listWith([entry(minute(2), changed), entry(minute(1), { "T-001": { due: ["", "x"] } })]),
      "",
    );
    expect(did).toHaveLength(2);
    expect(Buffer.byteLength(did[0]!.did)).toBeLessThan(1024);
  });
});
