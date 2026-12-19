import { afterAll, beforeAll, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";

import { ids, worked } from "../../../scripts/__tests__/fixtures/lists";
import { arrowsOf } from "../arrows";

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

// The menu on a right click finds a to-do by this name, so one without it has no menu.
test("every to-do of the map and of the table under it says which one it is", async () => {
  const { createMap } = await import("../map");
  const root = document.createElement("div");
  const nothing = () => {};
  const actions = { setStatus: nothing, setPriority: nothing };
  const map = createMap(root, actions as never, nothing);
  const todos = worked((all) => {
    all[0]!.steps[2]!.blockedBy = [];
  });
  map.draw(arrowsOf(todos, todos), "");
  const named = (selector: string) =>
    [...root.querySelectorAll<HTMLElement>(selector)].map((each) => each.dataset.todo!);
  expect(named("acme-flow-node").toSorted()).toEqual(["T-002", "T-003"]);
  expect(named("tbody tr")).toEqual(["T-001"]);
  expect([...named("acme-flow-node"), ...named("tbody tr")].toSorted()).toEqual(ids(todos));
});
