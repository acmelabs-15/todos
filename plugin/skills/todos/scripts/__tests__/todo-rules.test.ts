import { describe, expect, test } from "bun:test";

import type { List } from "../list";
import { blockedByEach, factOf, orderOf, toCheck, workOut } from "../todo-rules";
import { byId, entry, finishBlanket, picnicList, worked } from "./fixtures/lists";
import type { ListChange } from "./fixtures/lists";

/** Changes the invented list, and returns one to-do as it works out. */
function workedOne(id: string, change: (list: List) => void = () => {}) {
  const list = picnicList();
  change(list);
  return byId(workOut(list.todos), id);
}
function finish(list: List, ...ids: string[]) {
  for (const step of list.todos.flatMap((todo) => todo.steps)) {
    if (ids.includes(step.id)) {
      step.done = true;
    }
  }
}

/** No step of the blanket is done, not even the one that was. */
const untouched = (list: List) => {
  list.todos[1]!.steps[1]!.done = false;
};

describe("a to-do's status", () => {
  test("is To do when no step is checked", () =>
    expect(workedOne("T-002", untouched).status).toBe("To do"));
  test("is In progress when some steps are checked and no other to-do blocks it", () =>
    expect(workedOne("T-001", (list) => finish(list, "T-002.1")).status).toBe("In progress"));
  test("is In progress once somebody started, but not while it is blocked", () => {
    const start = (list: List) => {
      untouched(list);
      list.todos[1]!.started = true;
    };
    expect(workedOne("T-002", start).status).toBe("In progress");
    expect(workedOne("T-003", (list) => (list.todos[2]!.started = true)).status).toBe("Blocked");
  });
  test("is Done when every step is checked", () =>
    expect(workedOne("T-002", (list) => finish(list, "T-002.1")).status).toBe("Done"));
  test("is Blocked when another to-do blocks it", () =>
    expect(workedOne("T-003").status).toBe("Blocked"));
  test("is Blocked when another to-do blocks one of its steps, also while another step is free", () => {
    const picnic = workedOne("T-001");
    expect(picnic.status).toBe("Blocked");
    expect(picnic.nextStep).toMatchObject({ id: "T-001.2", openBlockers: [] });
  });
  test("is not Blocked by its own steps", () =>
    expect(
      workedOne("T-002", (list) => {
        untouched(list);
        list.todos[1]!.steps[0]!.blockedBy = ["T-002.2"];
      }).status,
    ).toBe("To do"));
  test("stays Done whatever blocked it", () => {
    const done = workedOne("T-003", (list) => {
      finish(list, "T-003.1");
    });
    expect(done.status).toBe("Done");
    expect(done.openBlockers).toEqual([]);
  });
});

test("factOf says what a list holds now, and nothing for what is not there", () => {
  const { todos } = picnicList();
  expect(factOf(todos, { id: "T-001.1", fact: "done" })).toBe(true);
  expect(factOf(todos, { id: "T-001", fact: "priority" })).toBe("P1");
  // A to-do with steps has no checkbox of its own.
  for (const id of ["T-001", "T-001.9", "T-009"]) {
    expect(factOf(todos, { id, fact: "done" })).toBeUndefined();
  }
});

describe("a to-do without steps", () => {
  const single =
    (parts: Partial<List["todos"][number]> = {}) =>
    (list: List) => {
      Object.assign(list.todos[2]!, { steps: [], blockedBy: [], ...parts });
    };
  test("is To do or Done, as it says itself", () => {
    expect(workedOne("T-003", single())).toMatchObject({ status: "To do", nextStep: undefined });
    expect(workedOne("T-003", single({ done: true })).status).toBe("Done");
  });
  test("is Blocked by another to-do, and stands after it", () => {
    const list = picnicList();
    single({ blockedBy: ["T-002"] })(list);
    const todos = workOut(list.todos);
    expect(byId(todos, "T-003")).toMatchObject({ status: "Blocked", openBlockers: ["T-002"] });
    expect(blockedByEach(todos).get("T-002")).toContain("T-003");
    expect(orderOf(todos).indexOf("T-002")).toBeLessThan(orderOf(todos).indexOf("T-003"));
  });
  test("is finished by a checkbox of its own, and then holds nothing up", () => {
    const list = picnicList();
    single()(list);
    list.todos[1]!.blockedBy = ["T-003"];
    expect(workOut(list.todos)[1]!.status).toBe("Blocked");
    const finished = workOut(list.todos, [{ id: "T-003", fact: "done", value: true }]);
    expect(finished.map(({ status }) => status)).toEqual(["Blocked", "In progress", "Done"]);
  });
});

describe("the next step", () => {
  test("is the first open step that nothing blocks", () => {
    const { nextStep } = workedOne("T-001", (list) => {
      list.todos[0]!.steps[1]!.blockedBy = ["T-003"];
      list.todos[0]!.steps[2]!.blockedBy = [];
    });
    expect(nextStep?.id).toBe("T-001.3");
  });
  test("is the first open step when all of them are blocked", () => {
    const { nextStep } = workedOne("T-001", (list) => finish(list, "T-001.2"));
    expect(nextStep).toMatchObject({ id: "T-001.3", openBlockers: ["T-002"] });
  });
  test("is missing when the to-do is done", () =>
    expect(workedOne("T-002", (list) => finish(list, "T-002.1")).nextStep).toBeUndefined());
});

describe("blockers", () => {
  test("stop holding things up once they are done", () => {
    const free = workedOne("T-003", (list) => finish(list, "T-002.1"));
    expect(free.status).toBe("In progress");
    expect(free.blockedBy).toEqual(["T-002"]);
    expect(free.openBlockers).toEqual([]);
  });
  test("of a to-do also block its steps", () =>
    expect(workedOne("T-003").steps[0]!.openBlockers).toEqual(["T-002"]));
});

describe("changes that are still being saved", () => {
  test("show at once and free what waited for them", () => {
    const todos = workOut(picnicList().todos, [{ id: "T-002.1", fact: "done", value: true }]);
    expect(byId(todos, "T-002").status).toBe("Done");
    expect(byId(todos, "T-003").status).toBe("In progress");
  });
  test("can be undone", () => {
    const list = picnicList();
    finish(list, "T-002.1");
    expect(
      byId(workOut(list.todos, [{ id: "T-002.1", fact: "done", value: false }]), "T-003").status,
    ).toBe("Blocked");
  });
  test("can say that somebody started, how urgent it is, and that a suggestion is gone", () => {
    const list = picnicList();
    list.todos[1]!.suggestion = "Check the size.";
    expect(
      workOut(list.todos, [
        { id: "T-002", fact: "started", value: true },
        { id: "T-002", fact: "priority", value: "P0" },
        { id: "T-002", fact: "suggestion", value: "" },
      ])[1],
    ).toMatchObject({ status: "In progress", started: true, priority: "P0", suggestion: "" });
  });
  test("leave the list that was passed in as it was", () => {
    const { todos } = picnicList();
    workOut(todos, [{ id: "T-002.1", fact: "done", value: true }]);
    expect(todos).toEqual(picnicList().todos);
  });
});

describe("the order of the to-dos", () => {
  test("priority comes first, then the due date, then the ID", () => {
    const apart: ListChange = (todos) => {
      for (const todo of todos) {
        for (const part of [todo, ...todo.steps]) {
          part.blockedBy = [];
        }
      }
    };
    const order = (change: ListChange) =>
      orderOf(
        worked((todos) => {
          apart(todos);
          change(todos);
        }),
      );
    expect(order(() => {})).toEqual(["T-003", "T-001", "T-002"]);
    expect(
      order((todos) => Object.assign(todos[1]!, { priority: "P1", due: "2030-05-20" })),
    ).toEqual(["T-003", "T-002", "T-001"]);
    expect(order((todos) => Object.assign(todos[1]!, { priority: "P1" }))).toEqual([
      "T-003",
      "T-001",
      "T-002",
    ]);
  });

  test("what blocks a to-do comes before it, and is as urgent as what it holds up", () => {
    // The blanket is only P2, but the P0 tomatoes wait for it.
    expect(orderOf(worked())).toEqual(["T-002", "T-003", "T-001"]);
  });

  test("urgency goes through a whole chain", () => {
    const chain: ListChange = (todos) => {
      todos[0]!.priority = "P3";
      todos[0]!.due = "";
      todos[0]!.steps[2]!.blockedBy = [];
      todos[1]!.blockedBy = ["T-001"];
    };
    expect(orderOf(worked(chain))).toEqual(["T-001", "T-002", "T-003"]);
  });

  test("a blocker that is done no longer moves anything", () => {
    expect(
      orderOf(
        worked((todos) => {
          finishBlanket(todos);
          todos[1]!.priority = "P3";
        }),
      ),
    ).toEqual(["T-003", "T-001", "T-002"]);
  });

  test("two to-dos that need a step of each other still both have a place", () => {
    const order = orderOf(
      worked((todos) => {
        todos[0]!.steps[2]!.blockedBy = ["T-002.1"];
        todos[1]!.steps.push({
          id: "T-002.2",
          text: "Wash it",
          done: false,
          order: 2,
          blockedBy: ["T-001.2"],
        });
      }),
    );
    expect(order.toSorted()).toEqual(["T-001", "T-002", "T-003"]);
  });
});

test("a to-do knows what waits for it", () => {
  expect(blockedByEach(worked())).toEqual(new Map([["T-002", ["T-001", "T-003"]]]));
  expect(blockedByEach(worked(finishBlanket))).toEqual(new Map());
});

describe("what to check after a person opened a to-do again", () => {
  const OPENED = "2025-05-03T08:00:00Z";
  const reopened = (change: ListChange = () => {}, by = "person") => {
    const { todos } = picnicList();
    // Somebody began to water, and then the blanket was open again.
    todos[1]!.history.unshift(entry(OPENED, { "T-002.1": { done: [true, false] } }, { by }));
    change(todos);
    return toCheck(todos, todos[1]!);
  };
  test("is what it blocks and somebody worked on", () =>
    expect(reopened()).toEqual(["T-001", "T-003"]));
  test("is not what nobody began", () =>
    expect(reopened((todos) => (todos[2]!.steps[1]!.done = false))).toEqual(["T-001"]));
  test("is not what somebody has changed since, or together with it", () =>
    expect(
      reopened((todos) => {
        todos[0]!.history.unshift(entry(OPENED, { "T-001.1": { done: [false, true] } }));
      }),
    ).toEqual(["T-003"]));
  test("is nothing once it is done again", () =>
    expect(reopened((todos) => (todos[1]!.steps[0]!.done = true))).toEqual([]));
  test("is nothing when an agent opened it, because that one asked", () =>
    expect(reopened(() => {}, "Claude")).toEqual([]));
});
