import { describe, expect, test } from "bun:test";

import { finishBlanket, ids, picnicList, worked } from "../../../scripts/__tests__/fixtures/lists";
import type { ListChange } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { block, blockOthers, canBeBlocked, canBlock, related, unblock } from "../blockers";

// In the picnic list, T-002 blocks the last step of T-001, and all of T-003.

describe("the to-dos that can block another one", () => {
  test("are the open ones that it doesn't block, and never itself", () => {
    const todos = worked();
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual(["T-002", "T-003"]);
    expect(ids(canBlock(todos, todos[1]!, []))).toEqual([]);
  });
  test("leave out the ones that were picked", () => {
    const todos = worked();
    expect(ids(canBlock(todos, todos[0]!, ["T-002"]))).toEqual(["T-003"]);
  });
  test("leave out what is done", () => {
    const todos = worked((all) => {
      all[2]!.steps[0]!.done = true;
    });
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual(["T-002"]);
  });
  test("leave out one that it blocks by way of another", () => {
    const todos = worked((all) => {
      all[1]!.blockedBy = ["T-001.2"];
    });
    expect(ids(canBlock(todos, todos[0]!, []))).toEqual([]);
  });
});

describe("the to-dos that another one can block", () => {
  test("are the open ones that don't block it, and never itself", () => {
    const todos = worked();
    expect(ids(canBeBlocked(todos, todos[2]!, []))).toEqual(["T-001"]);
    // The second one blocks a step of the first.
    expect(ids(canBeBlocked(todos, todos[0]!, []))).toEqual(["T-003"]);
    expect(ids(canBeBlocked(todos, todos[1]!, ["T-001", "T-003"]))).toEqual([]);
  });
  test("are none for one that is done, because it holds up nothing", () => {
    const todos = worked((all) => {
      all[2]!.steps[0]!.done = true;
    });
    expect(canBeBlocked(todos, todos[2]!, [])).toEqual([]);
    expect(ids(canBeBlocked(todos, todos[0]!, []))).toEqual([]);
  });
});

describe("changing what a to-do blocks", () => {
  test("adds it to the blockers of the ones that were picked", () => {
    expect(blockOthers(worked(), "T-003", ["T-001"])).toEqual([
      { id: "T-001", fact: "blockedBy", value: ["T-003"] },
    ]);
  });
  test("takes it from the ones that were left out, and from their steps", () => {
    expect(blockOthers(worked(), "T-002", ["T-003"])).toEqual([
      { id: "T-001.3", fact: "blockedBy", value: ["T-001.2"] },
    ]);
    expect(blockOthers(worked(), "T-002", ["T-001", "T-003"])).toEqual([]);
  });
});

describe("changing blockers", () => {
  test("sets the ones of the to-do itself, and is nothing when they stay the same", () => {
    const third = worked().at(2);
    expect(block(third!, ["T-002", "T-001"])).toEqual([
      { id: "T-003", fact: "blockedBy", value: ["T-002", "T-001"] },
    ]);
    expect(block(third!, ["T-002"])).toEqual([]);
  });
  test("leaves one that blocks only a step where it is, and adds a new one to the to-do itself", () => {
    const [first] = worked();
    expect(block(first!, ["T-002"])).toEqual([]);
    expect(block(first!, ["T-002", "T-003"])).toEqual([
      { id: "T-001", fact: "blockedBy", value: ["T-003"] },
    ]);
  });
  test("takes one that was left out from the steps too, and keeps the to-do's own steps", () =>
    expect(block(worked()[0]!, [])).toEqual([
      { id: "T-001.3", fact: "blockedBy", value: ["T-001.2"] },
    ]));
  test("makes the to-do blocked, and free again", () => {
    const { todos } = picnicList();
    const status = (value: string[]) =>
      workOut(todos, [{ id: "T-002", fact: "blockedBy", value }])[1]!.status;
    expect(status(["T-003"])).toBe("Blocked");
    expect(status([])).toBe("In progress");
  });
  test("takes a blocker from the to-do and from its steps, and leaves the others", () => {
    const [first, , third] = worked();
    expect(unblock(third!, "T-002")).toEqual([{ id: "T-003", fact: "blockedBy", value: [] }]);
    expect(unblock(first!, "T-002")).toEqual([
      { id: "T-001.3", fact: "blockedBy", value: ["T-001.2"] },
    ]);
    expect(unblock(first!, "T-003")).toEqual([]);
  });
});

describe("what a to-do's detail links to", () => {
  test("is what blocks it or one of its steps, and what it blocks", () => {
    const todos = worked();
    expect(ids(related(todos, "T-001").blockedBy)).toEqual(["T-002"]);
    expect(ids(related(todos, "T-002").blocks)).toEqual(["T-001", "T-003"]);
    expect(related(todos, "T-003").blocks).toEqual([]);
  });
  test("stays the same when a blocker is done, so that the chain can still be followed", () => {
    expect(ids(related(worked(finishBlanket), "T-003").blockedBy)).toEqual(["T-002"]);
  });
  test("leaves out the to-do itself when one of its steps blocks another", () => {
    const own: ListChange = (todos) => {
      todos[0]!.steps[2]!.blockedBy = ["T-001.2"];
    };
    expect(related(worked(own), "T-001")).toEqual({ blockedBy: [], blocks: [] });
  });
});
