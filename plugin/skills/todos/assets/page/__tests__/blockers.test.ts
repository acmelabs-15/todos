import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Todo } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { block, canBlock, externalId, settle, unblock } from "../blockers";

/** T-001 waits for T-002 with its last step, and T-003 waits for T-002. */
function worked(change: (todos: Todo[]) => void = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}
const ids = (todos: { id: string }[]) => todos.map(({ id }) => id);

describe("the to-dos that can block another one", () => {
  test("are the open ones that don't wait for it, and never itself", () => {
    const todos = worked();
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual(["T-002", "T-003"]);
    expect(ids(canBlock(todos, todos[1]!, []))).toEqual([]);
  });
  test("leave out the ones that were picked, also when only a step of them was", () => {
    const todos = worked();
    expect(ids(canBlock(todos, todos[0]!, ["T-002.1"]))).toEqual(["T-003"]);
  });
  test("leave out what is done", () => {
    const todos = worked((all) => {
      all[2]!.steps[0]!.done = true;
    });
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual(["T-002"]);
  });
  test("leave out one that waits for it by way of another", () => {
    const todos = worked((all) => {
      all[1]!.blockedBy = ["T-001.2"];
    });
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual([]);
  });
});

describe("changing blockers", () => {
  test("sets the ones of the to-do itself, and is nothing when they stay the same", () => {
    const third = worked().at(2);
    expect(block(third!, ["T-002", "T-001"])).toEqual([
      { id: "T-003", fact: "blockedBy", value: "T-002, T-001" },
    ]);
    expect(block(third!, ["T-002"])).toEqual([]);
  });
  test("makes the to-do blocked, and free again", () => {
    const { todos } = picnicList();
    const status = (value: string) =>
      workOut(todos, [{ id: "T-002", fact: "blockedBy", value }])[1]!.status;
    expect(status("T-003")).toBe("Blocked");
    expect(status("")).toBe("To do");
  });
  test("takes a blocker from the to-do and from its steps, and leaves the others", () => {
    const [first, , third] = worked();
    expect(unblock(third!, "T-002")).toEqual([{ id: "T-003", fact: "blockedBy", value: "" }]);
    expect(unblock(first!, "T-002")).toEqual([
      { id: "T-001.3", fact: "blockedBy", value: "T-001.2" },
    ]);
    expect(unblock(first!, "T-003")).toEqual([]);
  });
});

test("something outside the list is taken away, and the others stay", () => {
  const order = { text: "The order", url: "https://example.com/order" };
  const reply = { text: "A reply", url: "" };
  const change = (left: Todo["externalBlockers"]) => (todos: Todo[]) => {
    Object.assign(todos[2]!, { blockedBy: [], externalBlockers: left });
  };
  const tomatoes = worked(change([order, reply]))[2]!;
  const changes = settle(tomatoes, externalId(order));
  expect(workOut([tomatoes], changes)[0]!.externalBlockers).toEqual([reply]);
  const last = workOut([tomatoes], settle(workOut([tomatoes], changes)[0]!, externalId(reply)))[0]!;
  expect([last.externalBlockers, last.status]).toEqual([[], "To do"]);
});
