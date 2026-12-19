import { describe, expect, test } from "bun:test";
import type { List } from "../skills/todo/scripts/list";
import { workOut } from "../skills/todo/scripts/todo-rules";
import { byId, picnicList } from "./lists";

/** Changes the invented list, and returns one to-do as it works out. */
function worked(id: string, change: (list: List) => void = () => {}) {
  const list = picnicList();
  change(list);
  return byId(workOut(list.todos), id);
}
const check = (list: List, ...ids: string[]) =>
  list.todos.flatMap((todo) => todo.steps).forEach((step) => (step.done ||= ids.includes(step.id)));

describe("a to-do's status", () => {
  test("is To do when no step is checked", () => expect(worked("T-002").status).toBe("To do"));
  test("is In progress when some steps are checked", () => expect(worked("T-001").status).toBe("In progress"));
  test("is Done when every step is checked", () =>
    expect(worked("T-002", (list) => check(list, "T-002.1")).status).toBe("Done"));
  test("is Waiting while it waits on something outside the list", () =>
    expect(worked("T-001", (list) => (list.todos[0]!.waitingOn = "The park permit")).status).toBe("Waiting"));
  test("is Blocked when a blocker holds up every open step", () => {
    expect(worked("T-003").status).toBe("Blocked");
    expect(worked("T-001", (list) => check(list, "T-001.2")).status).toBe("Blocked");
  });
  test("stays Done whatever it waited on", () => {
    const done = worked("T-003", (list) => {
      check(list, "T-003.1");
      list.todos[2]!.waitingOn = "Rain";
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
    const { nextStep } = worked("T-001", (list) => check(list, "T-001.2"));
    expect(nextStep).toMatchObject({ id: "T-001.3", openBlockers: ["T-002"] });
  });
  test("is missing when the to-do is done", () =>
    expect(worked("T-002", (list) => check(list, "T-002.1")).nextStep).toBeUndefined());
});

describe("blockers", () => {
  test("stop holding things up once they are done", () => {
    const free = worked("T-003", (list) => check(list, "T-002.1"));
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
    check(list, "T-002.1");
    expect(byId(workOut(list.todos, [{ id: "T-002.1", done: false }]), "T-003").status).toBe("Blocked");
  });
  test("leave the list that was passed in as it was", () => {
    const { todos } = picnicList();
    workOut(todos, [{ id: "T-002.1", done: true }]);
    expect(todos).toEqual(picnicList().todos);
  });
});
