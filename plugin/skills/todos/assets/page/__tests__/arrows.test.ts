import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { Todo } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { arrowsOf, fitMap, shapeOf } from "../arrows";

/** The picnic, with something changed, as the map sees it. `inSight` picks what the view shows. */
function found(change: (todos: Todo[]) => void = () => {}, inSight = ["T-001", "T-002", "T-003"]) {
  const { todos } = picnicList();
  change(todos);
  const worked = workOut(todos);
  return arrowsOf(
    worked,
    worked.filter(({ id }) => inSight.includes(id)),
  );
}
const inWords = ({ arrows }: ReturnType<typeof found>) =>
  arrows.map(({ source, target, label }) => `${source} → ${target}${label ? ` ${label}` : ""}`);

describe("an arrow", () => {
  test("goes from each blocker to what waits for it, and names the step when only that waits", () => {
    const all = found();
    expect(inWords(all)).toEqual(["T-002 → T-001 for step 3", "T-002 → T-003"]);
    expect(all.linked.map(({ id }) => id)).toEqual(["T-001", "T-002", "T-003"]);
    expect(all.apart).toEqual([]);
  });

  test("names the steps on both ends", () =>
    expect(
      inWords(
        found(([picnic]) => {
          picnic!.steps[2]!.blockedBy = ["T-002.1"];
          picnic!.steps[1]!.blockedBy = ["T-002.1"];
        }),
      )[0],
    ).toBe("T-002 → T-001 after step 1, for steps 2 and 3"));

  test("is gone once nothing has to be waited for, and its to-dos stand with the others", () => {
    const done = found(([, blanket]) => {
      for (const step of blanket!.steps) {
        step.done = true;
      }
    });
    expect(done.arrows).toEqual([]);
    expect(done.apart.map(({ id }) => id)).toEqual(["T-001", "T-002", "T-003"]);
  });

  test("is gone when the one step that it waited for is done", () => {
    const { arrows } = found(([, blanket, tomatoes]) => {
      blanket!.steps.push({ id: "T-002.9", text: "Fold it", done: true, blockedBy: [] });
      tomatoes!.blockedBy = ["T-002.9"];
    });
    expect(arrows.map(({ target }) => target)).toEqual(["T-001"]);
  });

  test("brings in what blocks a to-do in sight, also when the view leaves that out", () => {
    const { linked, arrows } = found(undefined, ["T-003"]);
    expect(linked.map(({ id }) => id)).toEqual(["T-002", "T-003"]);
    expect(arrows).toHaveLength(1);
  });

  test("comes from something outside the list too, which is there once for all that it holds up", () => {
    const order = { text: "The order", url: "https://example.com/order" };
    const { externals, arrows, apart } = found(([picnic, blanket, tomatoes]) => {
      for (const todo of [picnic!, blanket!, tomatoes!]) {
        todo.blockedBy = [];
        todo.steps = [];
      }
      picnic!.externalBlockers = [order];
      tomatoes!.externalBlockers = [order];
    });
    expect(externals).toMatchObject([{ ...order, holdsUp: ["T-001", "T-003"] }]);
    expect(arrows.map(({ target }) => target)).toEqual(["T-001", "T-003"]);
    expect(apart.map(({ id }) => id)).toEqual(["T-002"]);
  });
});

describe("the map", () => {
  const arrows = (...pairs: string[]) =>
    pairs.map((pair) => ({ source: pair[0]!, target: pair[1]! }));

  test("is as long as its longest chain, and as wide as the most that stand beside each other", () => {
    expect(shapeOf(arrows("ab", "bc"))).toEqual({ long: 3, wide: 1 });
    expect(shapeOf(arrows("ab", "ac", "ad", "bd"))).toEqual({ long: 3, wide: 2 });
    expect(shapeOf([])).toEqual({ long: 0, wide: 0 });
  });
  test("has a shape also when the blockers go in a circle", () =>
    expect(shapeOf(arrows("ab", "ba")).long).toBeGreaterThan(0));
  test("goes to the right with room, and down where a chain would get too small", () => {
    const chain = { long: 3, wide: 1 };
    expect(fitMap(chain, 1000, 500)).toEqual({ direction: "right", height: 188 });
    expect(fitMap(chain, 340, 560).direction).toBe("down");
  });
  test("is never higher than the room it gets", () =>
    expect(fitMap({ long: 2, wide: 30 }, 1000, 500).height).toBeLessThanOrEqual(500));
});
