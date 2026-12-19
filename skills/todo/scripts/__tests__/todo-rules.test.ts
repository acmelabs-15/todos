import { describe, expect, test } from "bun:test";
import type { List } from "../list";
import { neededFor, orderOf, workOut } from "../todo-rules";
import { byId, picnicList } from "./fixtures/lists";

/** Changes the invented list, and returns one to-do as it works out. */
function worked(id: string, change: (list: List) => void = () => {}) {
  const list = picnicList();
  change(list);
  return byId(workOut(list.todos), id);
}
function finish(list: List, ...ids: string[]) {
  for (const step of list.todos.flatMap((todo) => todo.steps)) if (ids.includes(step.id)) step.done = true;
}

describe("a to-do's status", () => {
  test("is To do when no step is checked", () => expect(worked("T-002").status).toBe("To do"));
  test("is In progress when some steps are checked", () => expect(worked("T-001").status).toBe("In progress"));
  test("is Done when every step is checked", () =>
    expect(worked("T-002", (list) => finish(list, "T-002.1")).status).toBe("Done"));
  test("is Blocked while something outside the list holds it up", () =>
    expect(worked("T-001", (list) => (list.todos[0]!.externalBlockers = [{ text: "The park permit", url: "" }])).status).toBe("Blocked"));
  test("is Blocked when a blocker holds up every open step", () => {
    expect(worked("T-003").status).toBe("Blocked");
    expect(worked("T-001", (list) => finish(list, "T-001.2")).status).toBe("Blocked");
  });
  test("stays Done whatever it waited on", () => {
    const done = worked("T-003", (list) => {
      finish(list, "T-003.1");
      list.todos[2]!.externalBlockers = [{ text: "Rain", url: "" }];
    });
    expect(done.status).toBe("Done");
    expect(done.openBlockers).toEqual([]);
  });
});

describe("the next step", () => {
  test("is the first open step that nothing blocks", () => {
    const { nextStep } = worked("T-001", (list) => {
      list.todos[0]!.steps[1]!.blockedBy = ["T-003"];
      list.todos[0]!.steps[2]!.blockedBy = [];
    });
    expect(nextStep?.id).toBe("T-001.3");
  });
  test("is the first open step when all of them are blocked", () => {
    const { nextStep } = worked("T-001", (list) => finish(list, "T-001.2"));
    expect(nextStep).toMatchObject({ id: "T-001.3", openBlockers: ["T-002"] });
  });
  test("is missing when the to-do is done", () =>
    expect(worked("T-002", (list) => finish(list, "T-002.1")).nextStep).toBeUndefined());
});

describe("blockers", () => {
  test("stop holding things up once they are done", () => {
    const free = worked("T-003", (list) => finish(list, "T-002.1"));
    expect(free.status).toBe("To do");
    expect(free.blockedBy).toEqual(["T-002"]);
    expect(free.openBlockers).toEqual([]);
  });
  test("of a to-do also block its steps", () => expect(worked("T-003").steps[0]!.openBlockers).toEqual(["T-002"]));
});

describe("ticks that wait to be synced", () => {
  test("show at once and free what waited for them", () => {
    const todos = workOut(picnicList().todos, [{ id: "T-002.1", done: true }]);
    expect(byId(todos, "T-002").status).toBe("Done");
    expect(byId(todos, "T-003").status).toBe("To do");
  });
  test("can be undone", () => {
    const list = picnicList();
    finish(list, "T-002.1");
    expect(byId(workOut(list.todos, [{ id: "T-002.1", done: false }]), "T-003").status).toBe("Blocked");
  });
  test("leave the list that was passed in as it was", () => {
    const { todos } = picnicList();
    workOut(todos, [{ id: "T-002.1", done: true }]);
    expect(todos).toEqual(picnicList().todos);
  });
});

type Change = (todos: List["todos"]) => void;
function workedList(change: Change = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}
const finishBlanket: Change = (todos) => void (todos[1]!.steps[0]!.done = true);

describe("the order of the to-dos", () => {
  test("priority comes first, then the due date, then the ID", () => {
    const apart: Change = (todos) => {
      for (const todo of todos) for (const part of [todo, ...todo.steps]) part.blockedBy = [];
    };
    const order = (change: Change) => orderOf(workedList((todos) => (apart(todos), change(todos))));
    expect(order(() => {})).toEqual(["T-003", "T-001", "T-002"]);
    expect(order((todos) => Object.assign(todos[1]!, { priority: "P1", due: "2030-05-20" }))).toEqual(["T-003", "T-002", "T-001"]);
    expect(order((todos) => Object.assign(todos[1]!, { priority: "P1" }))).toEqual(["T-003", "T-001", "T-002"]);
  });

  test("what blocks a to-do comes before it, and is as urgent as what it holds up", () => {
    // The blanket is only P2, but the P0 tomatoes wait for it.
    expect(orderOf(workedList())).toEqual(["T-002", "T-003", "T-001"]);
  });

  test("urgency goes through a whole chain", () => {
    const chain: Change = (todos) => {
      todos[0]!.priority = "P3";
      todos[0]!.due = "";
      todos[0]!.steps[2]!.blockedBy = [];
      todos[1]!.blockedBy = ["T-001"];
    };
    expect(orderOf(workedList(chain))).toEqual(["T-001", "T-002", "T-003"]);
  });

  test("a blocker that is done no longer moves anything", () => {
    expect(orderOf(workedList((todos) => (finishBlanket(todos), (todos[1]!.priority = "P3"))))).toEqual(["T-003", "T-001", "T-002"]);
  });

  test("two to-dos that need a step of each other still both have a place", () => {
    const order = orderOf(
      workedList((todos) => {
        todos[0]!.steps[2]!.blockedBy = ["T-002.1"];
        todos[1]!.steps.push({ id: "T-002.2", text: "Wash it", done: false, blockedBy: ["T-001.2"] });
      }),
    );
    expect(order.toSorted()).toEqual(["T-001", "T-002", "T-003"]);
  });
});

test("a to-do knows what waits for it", () => {
  expect(neededFor(workedList())).toEqual(new Map([["T-002", ["T-001", "T-003"]]]));
  expect(neededFor(workedList(finishBlanket))).toEqual(new Map());
});
