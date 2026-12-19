import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { followsOf, saysOf, staySays } from "../revert-dialog";

/** The blanket is bought, and the tomatoes, which it blocked, can go on. */
function bought() {
  const { todos } = picnicList();
  todos[1]!.steps[0]!.done = true;
  return workOut(todos);
}
const reopen = [{ id: "T-002.1", fact: "done", value: false }] as const;
const naming = { names: new Map([["T-002", "Buy a blanket"]]), today: "2030-06-01" };

describe("the dialog before a revert", () => {
  test("says what goes back as something that is still to come", () => {
    expect(saysOf(bought(), [{ id: "T-001.1", fact: "done", value: false }], naming)).toContain(
      "Reopen step 1: Pick a park",
    );
    expect(saysOf(bought(), [...reopen], naming)).toEqual([
      "Done → To do",
      "Reopen step 1: Order one online",
    ]);
  });
  test("puts the title before what changes in another to-do", () =>
    expect(
      saysOf(bought(), [{ id: "T-001", fact: "priority", value: "P0" }, ...reopen], naming),
    ).toEqual([
      "Priority: Now → Today",
      "Buy a blanket: Done → To do",
      "Buy a blanket: Reopen step 1: Order one online",
    ]));
  test("names the to-dos that are blocked again, or no longer", () => {
    expect(followsOf(bought(), [...reopen], [])).toEqual(["Water the tomatoes is blocked again"]);
    expect(
      followsOf(workOut(picnicList().todos), [{ id: "T-002.1", fact: "done", value: true }], []),
    ).toEqual(["Water the tomatoes is no longer blocked"]);
  });
  test("also names one that starts over", () => {
    const todos = bought();
    const over = [{ id: "T-003", fact: "started", value: false }] as const;
    expect(followsOf(todos, [...reopen], [...over])).toEqual([
      "Water the tomatoes is blocked again",
    ]);
  });
  test.each([
    [
      "T-001",
      "due",
      "changed later",
      "The due date stays as it is, because it changed again later",
    ],
    [
      "T-001",
      "category",
      "gone",
      "The category stays as it is, because the list no longer has the old one",
    ],
    ["T-003.1", "done", "blocked", "Step 1 stays open, because it is blocked by Buy a blanket"],
  ] as const)("says why %s keeps its %s", (id, fact, why, says) =>
    expect(staySays(workOut(picnicList().todos), { id, fact, why })).toBe(says),
  );
});
