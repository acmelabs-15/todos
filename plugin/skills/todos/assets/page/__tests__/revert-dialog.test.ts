import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Change } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { backLines, followLines, staySays } from "../revert-dialog";
import { textOf } from "../words";

/** The blanket is bought, and the picnic and the tomatoes, which it blocked, can go on. */
function bought() {
  const { todos } = picnicList();
  todos[1]!.steps[0]!.done = true;
  return workOut(todos);
}
const reopen = [{ id: "T-002.1", fact: "done", value: false }] as const;
const back = (...changes: Change[]) => backLines(bought(), changes, "2030-06-01").map(textOf);
const follow = (...given: Parameters<typeof followLines>) => followLines(...given).map(textOf);

test("the dialog says that what was added stays", () =>
  expect(staySays(bought(), { id: "T-001.3", fact: "text", why: "added" })).toBe(
    "Step 3 stays, because nothing is ever deleted",
  ));

describe("the dialog before a revert", () => {
  test("says what goes back as something that is still to come", () => {
    expect(back({ id: "T-001.1", fact: "done", value: false })).toContain(
      "Reopen step 1: Pick a park",
    );
    expect(back(...reopen)).toEqual(["Done → In progress", "Reopen step 1: Order one online"]);
  });
  test("puts the title before what changes in another to-do", () =>
    expect(back({ id: "T-001", fact: "priority", value: "P0" }, ...reopen)).toEqual([
      "Priority: Now → Today",
      "Buy a blanket: Done → In progress",
      "Buy a blanket: Reopen step 1: Order one online",
    ]));
  test("names the to-dos that are blocked again, or no longer", () => {
    expect(follow(bought(), [...reopen], [])).toEqual([
      "Plan the picnic is blocked again",
      "Water the tomatoes is blocked again",
    ]);
    expect(
      follow(workOut(picnicList().todos), [{ id: "T-002.1", fact: "done", value: true }], []),
    ).toEqual(["Plan the picnic is no longer blocked", "Water the tomatoes is no longer blocked"]);
  });
  test("also names one that starts over", () => {
    const todos = bought();
    const over = [{ id: "T-003", fact: "started", value: false }] as const;
    expect(follow(todos, [...reopen], [...over])).toContain("Water the tomatoes is blocked again");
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
    ["T-003.1", "done", "blocked", "Step 1 stays open, because it is blocked by “Buy a blanket”"],
  ] as const)("says why %s keeps its %s", (id, fact, why, says) =>
    expect(staySays(workOut(picnicList().todos), { id, fact, why })).toBe(says),
  );
});
