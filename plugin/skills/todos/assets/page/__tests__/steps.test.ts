// @vitest-environment happy-dom
import { expect, test } from "bun:test";

import { byId, worked } from "../../../scripts/__tests__/fixtures/lists";

/** The steps of "Plan the picnic", whose second step of three is active, with its buttons where `buttons` says. */
async function picnicSteps(buttons: "heading" | "content") {
  const { createSteps, updateSteps } = await import("../steps");
  const nothing = () => {};
  const actions = { move: nothing, draw: nothing, setStatus: nothing, setPriority: nothing };
  const root = createSteps(actions as never, { buttons }) as HTMLElement & { expanded: boolean };
  const context = { saving: new Set<string>() };
  const draw = () => updateSteps(root, byId(worked(), "T-001"), context as never);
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
