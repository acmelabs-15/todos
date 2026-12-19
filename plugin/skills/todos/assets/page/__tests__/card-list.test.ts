import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { entriesOf, withFocused } from "../card-list";

const [one, two, three] = workOut(picnicList().todos);
const group = (key: string, ...todos: (typeof one)[]) => ({
  key,
  name: key,
  todos: todos.map((todo) => todo!),
});
const places = (...groups: ReturnType<typeof group>[]) =>
  entriesOf(groups).map(({ key, place, of }) => [key, place, of]);

describe("what stands in the list", () => {
  test("is every card, with its place in its group", () => {
    expect(places(group("open", one, two, three))).toEqual([
      ["T-001", 1, 3],
      ["T-002", 2, 3],
      ["T-003", 3, 3],
    ]);
  });
  test("is also the heading of what is done, but not the one that only a screen reader gets", () => {
    expect(places(group("open", one, three), group("done", two))).toEqual([
      ["T-001", 1, 2],
      ["T-003", 2, 2],
      ["group-done", 0, 1],
      ["T-002", 1, 1],
    ]);
  });
});

describe("the cards that are drawn", () => {
  test("are the ones near the screen", () => {
    expect(withFocused([4, 5, 6], -1)).toEqual([4, 5, 6]);
    expect(withFocused([4, 5, 6], 5)).toEqual([4, 5, 6]);
  });
  test("keep the one with the focus, in the order of the list", () => {
    expect(withFocused([4, 5, 6], 1)).toEqual([1, 4, 5, 6]);
    expect(withFocused([4, 5, 6], 11)).toEqual([4, 5, 6, 11]);
  });
});
