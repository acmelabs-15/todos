import { describe, expect, test } from "bun:test";
import { workOut } from "../skills/todo/scripts/todo-rules";
import { byId, picnicList } from "./lists";

describe("working out a to-do's state", () => {
  test("the status follows the steps: none, some, all", () => {
    const { todos } = picnicList();
    const steps = todos[0]!.steps;
    steps[0]!.done = false;
    expect(byId(workOut(todos), "T-001").status).toBe("To do");
    steps[0]!.done = true;
    expect(byId(workOut(todos), "T-001").status).toBe("In progress");
    steps.forEach((step) => (step.done = true));
    expect(byId(workOut(todos), "T-001").status).toBe("Done");
  });

  test("a to-do set to Waiting stays Waiting until every step is done", () => {
    const { todos } = picnicList();
    todos[0]!.status = "Waiting";
    expect(byId(workOut(todos), "T-001").status).toBe("Waiting");
    todos[0]!.steps.forEach((step) => (step.done = true));
    expect(byId(workOut(todos), "T-001").status).toBe("Done");
  });

  test("the next step is the first open step that nothing blocks", () => {
    const { todos } = picnicList();
    todos[0]!.steps[1]!.blockedBy = ["T-003"];
    todos[0]!.steps[2]!.blockedBy = [];
    expect(byId(workOut(todos), "T-001").nextStep).toBe("T-001.3 Pack the basket");
  });

  test("when every open step is blocked, the next step names the blocker", () => {
    const { todos } = picnicList();
    todos[0]!.steps[1]!.done = true;
    expect(byId(workOut(todos), "T-001").nextStep).toBe("T-001.3 Pack the basket (blocked by T-002)");
  });

  test("a to-do without steps keeps its own next step, and names its open blocker", () => {
    const { todos } = picnicList();
    expect(byId(workOut(todos), "T-003").nextStep).toBe("Fill the can (blocked by T-002)");
    todos[1]!.status = "Done";
    expect(byId(workOut(todos), "T-003").nextStep).toBe("Fill the can");
  });

  test("a done to-do has no next step and no open blocker", () => {
    const { todos } = picnicList();
    todos[2]!.status = "Done";
    const done = byId(workOut(todos), "T-003");
    expect(done.nextStep).toBe("");
    expect(done.openBlockers).toEqual([]);
  });

  test("a to-do's blocker also blocks its steps", () => {
    const { todos } = picnicList();
    todos[0]!.blockedBy = ["T-003"];
    expect(byId(workOut(todos), "T-001").steps[1]!.openBlockers).toEqual(["T-003"]);
  });
});

describe("ticks that wait to be synced", () => {
  test("a tick on a step shows at once and unblocks what waited for it", () => {
    const { todos } = picnicList();
    todos[1]!.status = "Done";
    const after = byId(workOut(todos, [{ id: "T-001.2", done: true }]), "T-001");
    expect(after.steps[1]!.done).toBe(true);
    expect(after.nextStep).toBe("T-001.3 Pack the basket");
  });

  test("a tick on a to-do without steps finishes it, and the undo opens it again", () => {
    const { todos } = picnicList();
    expect(byId(workOut(todos, [{ id: "T-002", done: true }]), "T-002").status).toBe("Done");
    todos[1]!.status = "Done";
    expect(byId(workOut(todos, [{ id: "T-002", done: false }]), "T-002").status).toBe("To do");
  });

  test("the list that was passed in is left as it was", () => {
    const { todos } = picnicList();
    workOut(todos, [{ id: "T-002", done: true }]);
    expect(todos).toEqual(picnicList().todos);
  });
});
