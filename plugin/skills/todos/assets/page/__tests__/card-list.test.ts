import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { entriesOf } from "../card-list";

const [one, two, three] = workOut(picnicList().todos);
const group = (label: string, ...todos: (typeof one)[]) => ({
  label,
  todos: todos.map((todo) => todo!),
});
const places = (...groups: ReturnType<typeof group>[]) =>
  entriesOf(groups).map(({ key, place, of }) => [key, place, of]);

describe("what stands in the list", () => {
  test("is the label of each group, and every card with its place in its group", () => {
    expect(places(group("Now", one, three), group("No due date", two))).toEqual([
      ["group-Now", 0, 2],
      ["T-001", 1, 2],
      ["T-003", 2, 2],
      ["group-No-due-date", 0, 1],
      ["T-002", 1, 1],
    ]);
  });
});
