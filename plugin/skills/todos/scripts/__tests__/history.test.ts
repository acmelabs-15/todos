import { describe, expect, test } from "bun:test";

import { playBack } from "../history";
import type { Entry, Todo } from "../list";
import { entry, picnicList } from "./fixtures/lists";

/** The picnic with these entries over the one that says it was added. */
function picnic(facts: Partial<Todo>, ...entries: Entry[]): Todo {
  const [todo] = picnicList().todos;
  return { ...todo!, ...facts, history: [...entries, ...todo!.history.slice(-1)] };
}

describe("playing a History back", () => {
  test("gives the to-do as it was before and after each action, the newest first", () => {
    const moments = playBack(
      picnic(
        { priority: "P0" },
        entry("2025-05-03T10:00:00Z", { "T-001": { priority: ["P3", "P0"] } }),
        entry("2025-05-02T10:00:00Z", {
          "T-001": { priority: ["P1", "P3"], due: ["", "2030-06-01"] },
          "T-001.1": { done: [false, true] },
        }),
      ),
    );
    const seen = moments.map(({ before, after }) => [
      [before.priority, before.due, before.steps[0]?.done],
      [after.priority, after.due, after.steps[0]?.done],
    ]);
    expect(seen.slice(0, 2)).toEqual([
      [
        ["P3", "2030-06-01", true],
        ["P0", "2030-06-01", true],
      ],
      [
        ["P1", "", false],
        ["P3", "2030-06-01", true],
      ],
    ]);
    expect(moments.flatMap(({ unexplained }) => unexplained)).toEqual([]);
  });

  test("takes a step out again before the action that added it", () => {
    const [{ before, after }] = playBack(
      picnic({}, entry("2025-05-03T10:00:00Z", { "T-001.3": { text: ["", "Pack the basket"] } })),
    ) as [ReturnType<typeof playBack>[number]];
    expect(before.steps.map(({ id }) => id)).toEqual(["T-001.1", "T-001.2"]);
    expect(after.steps).toHaveLength(3);
  });

  test("puts the steps in the order that they had", () => {
    const todo = picnic({}, entry("2025-05-03T10:00:00Z", { "T-001.1": { order: [9, 1] } }));
    expect(playBack(todo)[0]!.before.steps.map(({ id }) => id)).toEqual([
      "T-001.2",
      "T-001.3",
      "T-001.1",
    ]);
  });

  test("names a value that no entry explains, against the to-do and against the entry after it", () => {
    const [newest, older] = playBack(
      picnic(
        { priority: "P0", due: "2030-06-09" },
        entry("2025-05-03T10:00:00Z", {
          "T-001": { priority: ["P2", "P0"], due: ["", "2030-06-01"] },
        }),
        entry("2025-05-02T10:00:00Z", { "T-001": { priority: ["P1", "P3"] } }),
      ),
    );
    expect(newest!.unexplained).toEqual([
      { id: "T-001", fact: "due", said: "2030-06-01", found: "2030-06-09" },
    ]);
    expect(older!.unexplained).toEqual([
      { id: "T-001", fact: "priority", said: "P3", found: "P2" },
    ]);
  });

  test("goes on past an entry about something that is not here", () => {
    const moments = playBack(
      picnic({}, entry("2025-05-03T10:00:00Z", { "T-001.9": { done: [false, true] } })),
    );
    expect(moments).toHaveLength(2);
    expect(moments[0]!.unexplained).toEqual([
      { id: "T-001.9", fact: "done", said: true, found: undefined },
    ]);
  });
});
