import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Change, Todo } from "../../../scripts/list";
import { namesOf, workOut } from "../../../scripts/todo-rules";
import type { Status } from "../../../scripts/todo-rules";
import {
  activeStep,
  affectedBy,
  everyone,
  finish,
  jump,
  moveTo,
  next as pressNext,
  openedBy,
  previous,
  reviewAfter,
  start,
  startOver,
  whyNot,
} from "../moves";

/** The picnic, whose third step waits for the second one and for a blanket. */
function picnic(
  done: string[] = ["T-001.1"],
  { blanket = true, ...parts }: Partial<Todo> & { blanket?: boolean } = {},
) {
  const { todos } = picnicList();
  todos[1]!.steps[0]!.done = blanket;
  Object.assign(todos[0]!, parts);
  for (const step of todos[0]!.steps) {
    step.done = done.includes(step.id);
  }
  return workOut(todos)[0]!;
}
const all = ["T-001.1", "T-001.2", "T-001.3"];
const set =
  (value: boolean) =>
  (...ids: string[]): Change[] =>
    ids.map((id) => ({ id, fact: "done", value }));
const done = set(true);
const open = set(false);
const started = (value: boolean): Change => ({ id: "T-001", fact: "started", value });
const blocked = { blanket: false, blockedBy: ["T-002"] };

describe("the active step", () => {
  test("is the next one to do", () => expect(activeStep(picnic())?.id).toBe("T-001.2"));
  test("is the last one when all are done", () =>
    expect(activeStep(picnic(all))?.id).toBe("T-001.3"));
  test("is missing without steps", () =>
    expect(activeStep(picnic([], { steps: [] }))).toBeUndefined());
});

describe("the arrows", () => {
  test("Next finishes the active step, also the last one", () => {
    expect(pressNext(picnic())).toEqual(done("T-001.2"));
    expect(pressNext(picnic(["T-001.1", "T-001.2"]))).toEqual(done("T-001.3"));
  });
  test("Next is off on a blocked step and on a done to-do", () => {
    expect(pressNext(picnic([], blocked))).toBeUndefined();
    expect(pressNext(picnic(all))).toBeUndefined();
  });
  test("Previous opens the step before again, or the last one of a done to-do", () => {
    expect(previous(picnic(["T-001.1", "T-001.2"]))).toEqual(open("T-001.2"));
    expect(previous(picnic(all))).toEqual(open("T-001.3"));
    expect(previous(picnic([]))).toBeUndefined();
  });
});

describe("a click on a step in the stepper", () => {
  test("finishes the ones before it", () =>
    expect(jump(picnic([]), 2)).toEqual(done("T-001.1", "T-001.2")));
  test("opens it and the ones after it again", () =>
    expect(jump(picnic(all), 1)).toEqual(open("T-001.2", "T-001.3")));
  test("does nothing on the active one", () => expect(jump(picnic(), 1)).toEqual([]));
  test("is off when another to-do blocks a step on the way", () =>
    expect(jump(picnic([], blocked), 1)).toBeUndefined());
});

describe("a new status", () => {
  test("Done finishes every step that is left, also when one waits for another", () =>
    expect(finish(picnic())).toEqual(done("T-001.2", "T-001.3")));
  test("Done finishes a to-do without steps by its own ID", () =>
    expect(finish(picnic([], { steps: [] }))).toEqual(done("T-001")));
  test("Done is off while another to-do blocks any of it, and when it is done", () => {
    expect(finish(picnic(["T-001.1"], { blanket: false }))).toBeUndefined();
    expect(finish(picnic([], { steps: [], ...blocked }))).toBeUndefined();
    expect(finish(picnic(all))).toBeUndefined();
  });
  test("To do takes every step back, and that somebody started", () => {
    expect(startOver(picnic(["T-001.1", "T-001.2"], { started: true }))).toEqual([
      ...open("T-001.1", "T-001.2"),
      started(false),
    ]);
    expect(startOver(picnic([], { steps: [], done: true }))).toEqual(open("T-001"));
    expect(startOver(picnic([]))).toEqual([]);
  });
  test("In progress on a new to-do says that somebody started", () =>
    expect(start(picnic([]))).toEqual([started(true)]));
  test("In progress on a done one goes back to a step", () => {
    expect(start(picnic(all), 1)).toEqual(open("T-001.2", "T-001.3"));
    expect(start(picnic(all))).toEqual(open("T-001.3"));
  });
  test("In progress at the first step needs to say it started, because no step is done", () => {
    expect(start(picnic(all), 0)).toEqual([...open(...all), started(true)]);
    expect(start(picnic([], { steps: [], done: true }))).toEqual([...open("T-001"), started(true)]);
  });
});

describe("what waits for a to-do that is open again", () => {
  // T-002 is the blanket. The tomatoes wait for it, the last step of the picnic does too, and the picnic holds up a new one.
  function garden() {
    const { todos } = picnicList();
    for (const todo of todos) {
      for (const step of todo.steps) {
        step.done = true;
      }
    }
    todos.push({
      ...todos[1]!,
      id: "T-004",
      title: "Wash up",
      blockedBy: ["T-001"],
      steps: [{ id: "T-004.1", text: "Rinse", done: false, blockedBy: [], order: 1 }],
    });
    return workOut(todos);
  }
  const names = (affected: ReturnType<typeof affectedBy>): unknown[] =>
    affected.map(({ todo, hasProgress, under }) => [todo.id, hasProgress, ...names(under)]);
  const opened = () => openedBy(garden()[1]!, start(garden()[1]!));

  test("starts with the to-do itself and the steps that are no longer done", () => {
    expect(opened()).toEqual(["T-002", "T-002.1"]);
    expect(openedBy(picnic(["T-001.1", "T-001.2"]), open("T-001.2"))).toEqual(["T-001.2"]);
    expect(openedBy(picnic(), done("T-001.2"))).toEqual([]);
  });
  test("is every to-do that one of its blockers names, also a step's, and also a done one", () => {
    expect(names(affectedBy(garden(), opened(), new Set()))).toEqual([
      ["T-001", true],
      ["T-003", true],
    ]);
  });
  test("goes on under the ones that start over", () => {
    const affected = affectedBy(garden(), opened(), new Set(["T-001"]));
    expect(names(affected)).toEqual([
      ["T-001", true, ["T-004", false]],
      ["T-003", true],
    ]);
    expect(everyone(affected).map(({ id }) => id)).toEqual(["T-001", "T-004", "T-003"]);
  });
  test("names each to-do once, also when two steps need each other's to-do", () => {
    const todos = garden();
    todos[1]!.steps[0]!.blockedBy = ["T-001.1"];
    expect(names(affectedBy(todos, opened(), new Set(["T-001", "T-003"])))).toEqual([
      ["T-001", true, ["T-004", false]],
      ["T-003", true],
    ]);
  });
});

describe("a move to another status", () => {
  const changes = (...expected: Change[]) => ({ changes: expected });
  test("is the changes it takes, or none for the status it has", () => {
    expect(moveTo(picnic(), "Done")).toEqual(changes(...done("T-001.2", "T-001.3")));
    expect(moveTo(picnic(), "To do")).toEqual(changes(...open("T-001.1")));
    expect(moveTo(picnic([]), "In progress")).toEqual(changes(started(true)));
    expect(moveTo(picnic(), "In progress")).toEqual(changes());
  });
  test("asks what blocks it, also again, but not a done one", () => {
    expect(moveTo(picnic(), "Blocked")).toEqual({ asks: "blockers" });
    expect(moveTo(picnic([], blocked), "Blocked")).toEqual({ asks: "blockers" });
    expect(moveTo(picnic(all), "Blocked")).toBeUndefined();
  });
  test("asks for the step when a done one with several goes back to work", () => {
    expect(moveTo(picnic(all), "In progress")).toEqual({ asks: "step" });
    expect(moveTo(picnic([], { steps: [], done: true }), "In progress")).toEqual(
      changes(...open("T-001"), started(true)),
    );
  });
  test("is off while something blocks it", () => {
    for (const status of ["To do", "In progress", "Done"] as const) {
      expect(moveTo(picnic([], blocked), status)).toBeUndefined();
    }
  });
});

describe("what Claude looks at", () => {
  const todos = workOut(picnicList().todos);
  const blanket = todos[1]!;
  const asked = { ...blanket, review: ["T-001", "T-003"] };
  const finished = todos.map((todo) =>
    todo === blanket ? { ...todo, status: "Done" as const } : todo,
  );
  test("is what waits for a to-do that is open again", () =>
    expect(reviewAfter(blanket, affectedBy(todos, ["T-002"], new Set()), todos)).toEqual([
      { id: "T-002", fact: "review", value: ["T-001", "T-003"] },
    ] as never));
  test("is nothing more once it is done again", () =>
    expect(reviewAfter(asked, [], finished)).toEqual([{ id: "T-002", fact: "review", value: [] }]));
  test("stays as it is otherwise", () => {
    expect(reviewAfter(blanket, [], finished)).toEqual([]);
    expect(reviewAfter(asked, [], todos)).toEqual([]);
  });
});

describe("the reason why a to-do can't have a status", () => {
  const refused = (id: string, status: Status, change: (todos: Todo[]) => void = () => {}) => {
    const { todos } = picnicList();
    change(todos);
    const list = workOut(todos);
    const todo = list.find((each) => each.id === id)!;
    expect(moveTo(todo, status)).toBeUndefined();
    return whyNot(todo, status, namesOf(list));
  };
  test("names what blocks it, and what to do about it", () => {
    expect(refused("T-003", "Done")).toBe(
      "“Water the tomatoes” can’t be done yet. It is blocked by “Buy a blanket”.",
    );
    expect(refused("T-003", "In progress")).toBe(
      "“Water the tomatoes” stays blocked by “Buy a blanket”. Finish that first, or change what blocks it.",
    );
  });
  test("names every open blocker, also of a step", () =>
    expect(
      refused("T-001", "Done", (todos) => {
        todos[0]!.blockedBy = ["T-003"];
      }),
    ).toContain("It is blocked by “Water the tomatoes” and “Buy a blanket”."));
  test("says that a done one has to be opened first", () =>
    expect(
      refused("T-002", "Blocked", (todos) => {
        todos[1]!.steps[0]!.done = true;
      }),
    ).toBe("“Buy a blanket” is done, so nothing can block it. Give it another status first."));
});
