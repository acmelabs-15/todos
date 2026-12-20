// @vitest-environment happy-dom
import { expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { byLane } from "../lanes";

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
  /** What a person reads on the card of a to-do: its facts by name, and its step. */
  const card = (id: string) => {
    const element = root.querySelector(`[data-todo="${id}"]`)!;
    const shown = (each: Element) => !each.closest("[hidden]");
    const text = (each: Element) => each.textContent.replaceAll(/\s+/gu, " ").trim();
    return {
      facts: [...element.querySelectorAll(".facts > div, .facts > dl > div")]
        .filter(shown)
        .map((row) => [text(row.querySelector("dt")!), text(row.querySelector("dd")!)]),
      step: [...element.querySelectorAll(".step-line")].filter(shown).map(text),
    };
  };
  return { draw, lanes, toggle, card };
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

test("a card names its due date and its priority, and shows its active step", async () => {
  const { draw, card } = await boardOf();
  draw();
  expect(card("T-001")).toEqual({
    facts: [
      ["Due", "In 2 days"],
      ["Priority", "Now"],
    ],
    step: ["Step 2 of 3 Invite two friends"],
  });
});

test("a card without a due date or steps shows only its priority", async () => {
  const { draw, card } = await boardOf();
  draw((todos) => {
    todos[1]!.steps = [];
  });
  expect(card("T-002")).toEqual({ facts: [["Priority", "Soon"]], step: [] });
});
