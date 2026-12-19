import { expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { arrows } from "../map";

test("an arrow goes from each blocker to what it blocks", () => {
  const { linked, edges } = arrows(workOut(picnicList().todos));
  expect(edges.map(({ source, target }) => `${source} → ${target}`)).toEqual([
    "T-002 → T-001",
    "T-002 → T-003",
  ]);
  expect(linked.map((todo) => todo.id)).toEqual(["T-001", "T-002", "T-003"]);
});

test("an arrow needs both of its to-dos in sight", () => {
  const [picnic, , tomatoes] = workOut(picnicList().todos);
  expect(arrows([picnic!, tomatoes!])).toEqual({ linked: [], edges: [] });
});
