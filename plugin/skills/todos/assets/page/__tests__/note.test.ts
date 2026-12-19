import { describe, expect, test } from "bun:test";

import { row } from "../../../scripts/__tests__/fixtures/lists";
import { createNote } from "../note";

/** What the room lets a page say about its viewer. */
const MOST_BYTES = 4096;

function told() {
  const said: Record<string, unknown>[] = [];
  const note = createNote();
  note.connect({
    async presence(patch) {
      said.push(structuredClone(patch));
    },
  });
  return { note, last: () => said.at(-1), times: () => said.length };
}

describe("the note for Claude", () => {
  test("has what the person changed, newest first, and the to-do they look at", () => {
    const { note, last } = told();
    note.saved([row("2030-06-01T09:00:00Z", "T-001.2", "Checked")]);
    note.saved([row("2030-06-01T09:05:00Z", "T-002", "Priority: P1 → P0")]);
    note.look("T-002");
    expect(last()).toMatchObject({
      open: "T-002",
      changes: [
        { at: "2030-06-01T09:05:00Z", id: "T-002", change: "Priority: P1 → P0" },
        { at: "2030-06-01T09:00:00Z", id: "T-001.2", change: "Checked" },
      ],
    });
    note.look("");
    expect(last()).toMatchObject({ open: null });
  });

  test("is not sent again when the person still looks at the same to-do", () => {
    const { note, times } = told();
    note.look("T-001");
    const before = times();
    note.look("T-001");
    expect(times()).toBe(before);
  });

  test("stays small enough to be sent, however much changes", () => {
    const { note, last } = told();
    const blockers = Array.from({ length: 200 }, (_, index) => `T-${index + 100}`).join(", ");
    for (let count = 0; count < 60; count += 1) {
      note.saved([row("2030-06-01T09:00:00.000Z", "T-001", `Blocked by: blank → ${blockers}`)]);
    }
    expect(Buffer.byteLength(JSON.stringify(last()))).toBeLessThan(MOST_BYTES);
    expect((last()!.changes as unknown[]).length).toBeGreaterThan(5);
  });
});
