import { describe, expect, test } from "bun:test";
import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { shownStep } from "../steps";

const picnic = (done: string[] = ["T-001.1"]) => {
  const todo = picnicList().todos[0]!;
  return workOut([{ ...todo, steps: todo.steps.map((step) => ({ ...step, done: done.includes(step.id) })) }])[0]!;
};

describe("the step that a to-do shows", () => {
  test("is its next step, until a person moves to another one", () => {
    expect(shownStep(picnic()).id).toBe("T-001.2");
    expect(shownStep(picnic(), "T-001.1").id).toBe("T-001.1");
  });

  test("is its next step again when the one that was moved to is gone", () => {
    expect(shownStep(picnic(), "T-001.9").id).toBe("T-001.2");
  });

  test("is its last one when every step is done", () => {
    expect(shownStep(picnic(["T-001.1", "T-001.2", "T-001.3"])).id).toBe("T-001.3");
  });
});
