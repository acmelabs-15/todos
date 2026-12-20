// @vitest-environment happy-dom
import { expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { byLane } from "../lanes";

/** happy-dom never says that a card is near the screen. This one does when a test asks. */
const watched: { report: IntersectionObserverCallback; targets: Set<Element> }[] = [];
globalThis.IntersectionObserver = class {
  readonly targets = new Set<Element>();
  constructor(report: IntersectionObserverCallback) {
    watched.push({ report, targets: this.targets });
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
} as unknown as typeof IntersectionObserver;

/** Brings every card near the screen. */
function bringNear() {
  for (const { report, targets } of watched) {
    const entries = [...targets].map((target) => ({ target, isIntersecting: true }));
    report(entries as unknown as IntersectionObserverEntry[], {} as IntersectionObserver);
  }
}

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
      buttons: [...element.querySelectorAll(".previous, .next")].map(text),
    };
  };
  return { draw, lanes, toggle, card, root };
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
    buttons: [],
  });
});

test("a card without a due date or steps shows only its priority", async () => {
  const { draw, card } = await boardOf();
  draw((todos) => {
    todos[1]!.steps = [];
  });
  expect(card("T-002")).toEqual({ facts: [["Priority", "Soon"]], step: [], buttons: [] });
});

test("a card near the screen shows the same facts and step, and its buttons once its steps are open", async () => {
  const { draw, card, root } = await boardOf();
  draw();
  bringNear();
  const near = card("T-001");
  expect(near).toEqual({
    facts: [
      ["Due", "In 2 days"],
      ["Priority", "Now"],
    ],
    step: ["Step 2 of 3 Invite two friends"],
    buttons: [],
  });
  const card001 = root.querySelector('[data-todo="T-001"]')!;
  expect(card001.querySelector("acme-data-list .priority-menu")).not.toBeNull();
  const steps = card001.querySelector(".steps") as HTMLElement & { expanded: boolean };
  steps.expanded = true;
  draw();
  expect(card("T-001").buttons).toEqual(["Prev", "Next"]);
});

test("a done card shows no facts, and its last step as done", async () => {
  const { draw, card } = await boardOf();
  draw((todos) => {
    for (const step of todos[1]!.steps) {
      step.done = true;
    }
  });
  expect(card("T-002")).toEqual({
    facts: [],
    step: ["Step 2 of 2, done Measure the old one"],
    buttons: [],
  });
});
