// @vitest-environment happy-dom
import { expect, test } from "bun:test";

import { byId, worked } from "../../../scripts/__tests__/fixtures/lists";

/** The width of the screen in rem. happy-dom answers no media query, so this one answers by it. */
let width = 80;
globalThis.matchMedia = ((query: string) => ({
  get matches() {
    const least = /min-width: (?<rem>[\d.]+)rem/u.exec(query)?.groups?.rem;
    const most = /max-width: (?<rem>[\d.]+)rem/u.exec(query)?.groups?.rem;
    return (!least || width >= Number(least)) && (!most || width <= Number(most));
  },
  addEventListener: () => {},
})) as unknown as typeof matchMedia;

/**
 * The steps of a to-do of the picnic, with its buttons where `buttons` says. "Plan the
 * picnic" (T-001) has its second step of three active, "Buy a blanket" (T-002) its last.
 */
async function picnicSteps(buttons?: "heading" | "content", id = "T-001") {
  const { createSteps, updateSteps } = await import("../steps");
  const nothing = () => {};
  const actions = { move: nothing, draw: nothing, setStatus: nothing, setPriority: nothing };
  const root = createSteps(actions as never, buttons && { buttons }) as HTMLElement & {
    expanded: boolean;
  };
  const context = { saving: new Set<string>() };
  const draw = () => updateSteps(root, byId(worked(), id), context as never);
  draw();
  /** The words of each button, and where it stands. */
  const buttonsNow = () =>
    [...root.querySelectorAll(".previous, .next")].map((button) => ({
      words: button.textContent,
      inHeading: Boolean(button.closest(".steps-head")),
    }));
  const open = () => {
    root.expanded = true;
    draw();
  };
  return { buttonsNow, open };
}

test("in the heading, the steps have two arrows while they are closed", async () => {
  const { buttonsNow } = await picnicSteps("heading");
  expect(buttonsNow()).toEqual([
    { words: "", inHeading: true },
    { words: "", inHeading: true },
  ]);
});

test("after the steps, the buttons are Prev and Next, and only once the steps are open", async () => {
  const { buttonsNow, open } = await picnicSteps("content");
  expect(buttonsNow()).toEqual([]);
  open();
  expect(buttonsNow()).toEqual([
    { words: "Prev", inHeading: false },
    { words: "Next", inHeading: false },
  ]);
});

test("by default the buttons stand in the heading, and on a phone after the steps", async () => {
  width = 80;
  const wide = await picnicSteps();
  expect(wide.buttonsNow().map(({ inHeading }) => inHeading)).toEqual([true, true]);
  width = 30;
  const phone = await picnicSteps();
  phone.open();
  expect(phone.buttonsNow()).toEqual([
    { words: "Prev", inHeading: false },
    { words: "Next", inHeading: false },
  ]);
  width = 80;
});

test("on the last open step, Next says Complete, because it also finishes the to-do", async () => {
  const { buttonsNow, open } = await picnicSteps("content", "T-002");
  open();
  expect(buttonsNow().map(({ words }) => words)).toEqual(["Prev", "Complete"]);
});
