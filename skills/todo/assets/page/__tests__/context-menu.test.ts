import { expect, test } from "bun:test";
import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { nameFor, stepToDo } from "../context-menu";

const [picnic, blanket, tomatoes] = workOut(picnicList().todos);

test("a to-do is named the way a person can paste it to Claude", () => {
  expect(nameFor(blanket!)).toBe("T-002: Buy a blanket");
});

test("only a next step that nothing blocks can be marked done", () => {
  expect(stepToDo(picnic!)?.id).toBe("T-001.2");
  expect(stepToDo(tomatoes!)).toBeUndefined();
});
