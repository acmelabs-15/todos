import { afterAll, beforeAll, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { byLane } from "../arrange";

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

/** A board, and what stands in each of its lanes. The page's parts look for a browser when they load. */
async function boardOf() {
  const { createBoard } = await import("../board");
  const { todos } = picnicList();
  const root = document.createElement("div");
  const nothing = () => {};
  const context = {
    names: new Map(),
    today: "2030-05-30",
    timeZone: "UTC",
    effects: [],
    refused: undefined,
    saving: new Set<string>(),
  };
  const list = { categories: ["Home", "Garden"], today: context.today };
  const board = createBoard(root, {
    can: () => true,
    drop: nothing,
    move: nothing,
    setStatus: nothing,
    setPriority: nothing,
    dismiss: nothing,
    draw: () => board.draw(byLane(workOut(todos), "category", list), context),
  });
  const draw = (change: (all: List["todos"]) => void = nothing) => {
    change(todos);
    board.draw(byLane(workOut(todos), "category", list), context);
  };
  const lanes = () =>
    [...root.querySelectorAll("tbody")].map((lane) =>
      [...lane.querySelectorAll("li")].map((card) => card.dataset.todo).join(" "),
    );
  const toggle = (lane: number) =>
    root.querySelectorAll<HTMLElement>(".lane-toggle")[lane]!.click();
  return { draw, lanes, toggle };
}

test("a lane that was closed and opened again keeps its cards when another one gets a new to-do", async () => {
  const { draw, lanes, toggle } = await boardOf();
  draw();
  expect(lanes()).toEqual(["T-002 T-001", "T-003"]);
  toggle(0);
  expect(lanes()).toEqual(["", "T-003"]);
  toggle(0);
  expect(lanes()).toEqual(["T-002 T-001", "T-003"]);
  draw((todos) => todos.push({ ...structuredClone(todos[2]!), id: "T-004", blockedBy: [] }));
  expect(lanes()).toEqual(["T-002 T-001", "T-004 T-003"]);
});
