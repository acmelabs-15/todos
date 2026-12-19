import { describe, expect, test } from "bun:test";

import { added, entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Todo } from "../../../scripts/list";
import { effectsOf } from "../effects";

const day = (number: number) => `2030-05-${String(number).padStart(2, "0")}T10:00:00Z`;

/** The blanket blocks the tomatoes, and here not the picnic. Each change gives the to-dos facts and entries. */
function list(change: (todos: { picnic: Todo; blanket: Todo; tomatoes: Todo }) => void) {
  const { todos } = picnicList();
  const [picnic, blanket, tomatoes] = todos as [Todo, Todo, Todo];
  picnic.steps[2]!.blockedBy = [];
  change({ picnic, blanket, tomatoes });
  return todos;
}
const done = (id: string, value = true) => ({
  [id]: { done: [!value, value] as [unknown, unknown] },
});

describe("what an action blocks and unblocks", () => {
  test("is every to-do whose last open blocker it finished, and again when it opens one", () => {
    const todos = list(({ blanket }) => {
      blanket.history.unshift(
        entry(day(4), done("T-002.1", false)),
        entry(day(3), done("T-002.1")),
      );
    });
    expect(effectsOf(todos)).toEqual([
      { at: day(4), todo: "T-003", by: "T-002", blocked: true },
      { at: day(3), todo: "T-003", by: "T-002", blocked: false },
    ]);
  });

  test("is also a to-do of which it blocks only one step", () => {
    const todos = list(({ picnic, blanket, tomatoes }) => {
      tomatoes.blockedBy = [];
      picnic.steps[2]!.blockedBy = ["T-002"];
      blanket.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
    });
    expect(effectsOf(todos)).toEqual([{ at: day(3), todo: "T-001", by: "T-002", blocked: false }]);
  });

  test("leaves out one that something else still blocks", () => {
    const todos = list(({ blanket, tomatoes }) => {
      tomatoes.blockedBy = ["T-001", "T-002"];
      blanket.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
    });
    expect(effectsOf(todos)).toEqual([]);
  });

  test("goes by the blockers that a to-do had at the time", () => {
    const todos = list(({ blanket, tomatoes }) => {
      blanket.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
      tomatoes.blockedBy = [];
      tomatoes.history.unshift(entry(day(5), { "T-003": { blockedBy: [["T-002"], []] } }));
    });
    expect(effectsOf(todos)).toEqual([{ at: day(3), todo: "T-003", by: "T-002", blocked: false }]);
    // Without a blocker at the time, it was not blocked.
    const later = list(({ blanket, tomatoes }) => {
      blanket.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
      tomatoes.history.unshift(entry(day(5), { "T-003": { blockedBy: [[], ["T-002"]] } }));
    });
    expect(effectsOf(later)).toEqual([]);
  });

  test("is also a step that Claude adds to one that was done", () => {
    const todos = list(({ blanket }) => {
      blanket.steps[0]!.done = true;
      blanket.steps.push({ id: "T-002.2", text: "Wash it", done: false, blockedBy: [], order: 2 });
      blanket.history.unshift(
        entry(day(4), { "T-002.2": { text: ["", "Wash it"] } }),
        entry(day(3), done("T-002.1")),
      );
    });
    expect(effectsOf(todos).map(({ at, blocked }) => [at, blocked])).toEqual([
      [day(4), true],
      [day(3), false],
    ]);
  });

  test("looks at an action as a whole, whichever of its to-dos comes first", () => {
    const todos = list(({ blanket, tomatoes }) => {
      // The blanket is opened again, and the tomatoes start over with it.
      blanket.history.unshift(
        entry(day(5), done("T-002.1", false)),
        entry(day(3), done("T-002.1")),
      );
      tomatoes.started = false;
      tomatoes.history.unshift(
        entry(day(5), { "T-003": { started: [true, false] } }, { because: "T-002" }),
        entry(day(4), { "T-003": { started: [false, true] } }),
      );
    });
    expect(effectsOf(todos)).toEqual([
      { at: day(5), todo: "T-003", by: "T-002", blocked: true },
      { at: day(3), todo: "T-003", by: "T-002", blocked: false },
    ]);
    expect(effectsOf(todos.toReversed())).toEqual(effectsOf(todos));
  });

  test("leaves out one that is done, and one that was not there yet", () => {
    const finished = list(({ blanket, tomatoes }) => {
      blanket.steps[0]!.done = true;
      tomatoes.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
    });
    expect(effectsOf(finished)).toEqual([]);
    const later = list(({ blanket, tomatoes }) => {
      blanket.steps[0]!.done = true;
      blanket.history.unshift(entry(day(3), done("T-002.1")));
      tomatoes.history = [added("T-003", tomatoes.title, day(9))];
    });
    expect(effectsOf(later)).toEqual([]);
  });
});
