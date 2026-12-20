// @vitest-environment happy-dom
import { describe, expect, test } from "bun:test";

import { entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { byLane } from "../lanes";

/** A board, and what stands in each of its lanes. The page's parts look for a browser when they load. */
async function boardOf() {
  const { createBoard } = await import("../board");
  const { todos } = picnicList();
  // The board draws its lists only once they are in the page, as they are on the real page.
  const root = document.createElement("div");
  document.body.replaceChildren(root);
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
    root.querySelectorAll<HTMLElement>("tbody .lane-toggle")[lane]!.click();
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

test("a card has the data list and the steps of a list card, and its buttons once its steps are open", async () => {
  const { draw, card, root } = await boardOf();
  draw();
  expect(card("T-001")).toEqual({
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

/** Copies of "Buy a blanket", without steps, in its lane and its column. */
const copies =
  (count: number, done = false) =>
  (todos: List["todos"]) => {
    for (let index = 0; index < count; index += 1) {
      todos.push({ ...structuredClone(todos[1]!), id: `T-${100 + index}`, steps: [], done });
    }
  };

/** The height of a list in pixels, as its style says. */
const heightOf = (list: HTMLElement) => Number(list.style.height.replace("px", "") || "0");

/** The cards in the page and the room of the list of the column with the most to-dos. */
function longestGroupsColumn(root: HTMLElement) {
  const [list] = [...root.querySelectorAll<HTMLElement>("td ul")].toSorted(
    (a, b) => heightOf(b) - heightOf(a),
  );
  return { cards: list!.querySelectorAll("li").length, height: heightOf(list!) };
}

test("a group's column with many to-dos draws only the cards near the screen, and keeps the room of all", async () => {
  const { draw, root } = await boardOf();
  draw(copies(60));
  const { cards, height } = longestGroupsColumn(root);
  expect(cards).toBeGreaterThan(0);
  expect(cards).toBeLessThan(30);
  expect(height).toBeGreaterThan(60 * 100);
});

test("Done keeps room for all of its cards, and has no button for more", async () => {
  const { draw, root } = await boardOf();
  draw(copies(12, true));
  expect(root.querySelector(".more")).toBeNull();
  expect(longestGroupsColumn(root).height).toBeGreaterThan(12 * 100);
});

test("a to-do with the focus keeps its card when it moves to a place that isn't drawn", async () => {
  const { draw, root } = await boardOf();
  draw(copies(60));
  const [first] = root.querySelectorAll<HTMLElement>('td[data-status="To do"] li[data-index="0"]');
  const id = first!.dataset.todo!;
  first!.querySelector<HTMLElement>(".todo-link")!.focus();
  // Forty to-dos come before it, as the page would sort ones of a higher priority.
  draw((todos) => {
    const before = Array.from({ length: 40 }, (_, index) => ({
      ...structuredClone(todos[1]!),
      id: `T-${300 + index}`,
      steps: [],
    }));
    todos.unshift(...before);
  });
  const card = root.querySelector<HTMLElement>(`li[data-todo="${id}"]`);
  expect(Number(card?.dataset.index)).toBeGreaterThan(30);
  expect(card?.contains(document.activeElement)).toBe(true);
});

test("Done shows the to-do that changed last first", async () => {
  const { draw, root } = await boardOf();
  const doneAt = (id: string, at: string) => (todos: List["todos"]) => {
    todos.push({
      ...structuredClone(todos[1]!),
      id,
      steps: [],
      done: true,
      history: [entry(at, { [id]: { done: [false, true] } })],
    });
  };
  draw((todos) => {
    doneAt("T-150", "2025-06-01T10:00:00Z")(todos);
    doneAt("T-151", "2025-07-01T10:00:00Z")(todos);
  });
  const done = [...root.querySelectorAll<HTMLElement>('td[data-status="Done"] li')]
    .toSorted((a, b) => Number(a.dataset.index) - Number(b.dataset.index))
    .map((card) => card.dataset.todo);
  expect(done).toEqual(["T-151", "T-150"]);
});

test("the button of the lane bar closes the lane that the bar shows", async () => {
  const { draw, lanes, root } = await boardOf();
  draw();
  const [row] = root.querySelectorAll<HTMLElement>("tr.lane");
  const bar = root.querySelector<HTMLElement>(".lane-bar")!;
  bar.dataset.lane = row!.dataset.lane;
  bar.querySelector<HTMLElement>(".lane-toggle")!.click();
  expect(lanes()[0]).toBe("");
});

/*
 * The button of the design system moves `aria-expanded` from its own element to the
 * native button inside it, where the page's styles can't see it (RES-018). So a closed
 * lane's button says so in `data-closed`, which turns its arrow.
 */
describe("a closed lane's button carries data-closed", () => {
  /**
   * Clicks a lane's button twice and gives what `closed` read after each click. Which
   * lanes are closed stays from one test to the next, so a test looks at both states.
   */
  const twice = (click: () => void, closed: () => boolean) =>
    [1, 2].map(() => {
      click();
      return closed();
    });

  test("in the lane's heading", async () => {
    const { draw, lanes, toggle, root } = await boardOf();
    draw();
    const heading = () => root.querySelector<HTMLElement>("tbody .lane-toggle")!;
    // A closed lane draws no card.
    const states = twice(
      () => toggle(0),
      () => {
        expect("closed" in heading().dataset).toBe(lanes()[0] === "");
        return "closed" in heading().dataset;
      },
    );
    expect(new Set(states)).toEqual(new Set([false, true]));
  });

  test("in the lane bar, which shows that lane, from either button", async () => {
    const { draw, toggle, root } = await boardOf();
    draw();
    // The first lane's heading went up past the bar's line, so the bar shows that lane.
    const [row] = root.querySelectorAll<HTMLElement>("tr.lane");
    row!.getBoundingClientRect = () => new DOMRect(0, -10, 0, 0);
    const button = (where: string) => root.querySelector<HTMLElement>(`${where} .lane-toggle`)!;
    const closed = (where: string) => "closed" in button(where).dataset;
    const inStep = () => {
      expect(closed(".lane-bar")).toBe(closed("tbody"));
      return closed(".lane-bar");
    };
    expect(new Set(twice(() => toggle(0), inStep))).toEqual(new Set([false, true]));
    expect(new Set(twice(() => button(".lane-bar").click(), inStep))).toEqual(
      new Set([false, true]),
    );
  });
});

describe("the lane in sight under the names of the columns", () => {
  test("is the last lane whose heading went past the line", async () => {
    const { laneInSight } = await import("../board");
    expect(laneInSight([100, 900], 200, 40)).toEqual({ index: 0, push: 0 });
    expect(laneInSight([100, 150, 900], 200, 40)).toEqual({ index: 1, push: 0 });
  });
  test("is pushed up by the next heading as it comes to the line", async () => {
    const { laneInSight } = await import("../board");
    expect(laneInSight([100, 220], 200, 40)).toEqual({ index: 0, push: -20 });
  });
  test("is none while the first heading is still under the line", async () => {
    const { laneInSight } = await import("../board");
    expect(laneInSight([300, 900], 200, 40)).toBeUndefined();
    expect(laneInSight([], 200, 40)).toBeUndefined();
  });
});
