/**
 * The steps of a to-do, the same on a card and in the detail view. The heading
 * names the active step and has the buttons to go back and on, and it opens a
 * stepper with all of them.
 */
import { keyOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { tellPointed } from "./choice-menu";
import type { DrawContext, TodoActions } from "./context";
import { fill, h, isPhone, keyedParts, noted, part, setAttribute, setText } from "./dom";
import { inWords, linkToTodo } from "./marks";
import { activeStep, jump, previous as goBack, next as goOn } from "./moves";

type Button = HTMLElement & { disabled: boolean; loading: boolean };

/** The to-do that each section shows now. Its buttons stay while it changes. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();
/** The to-dos whose steps are open on their cards. A card shows another to-do once its own scrolls away. */
const opened = new Set<string>();
const placers = new WeakMap<HTMLElement, () => void>();

const createArrow = (name: string) =>
  h("acme-icon-button", { class: name, variant: "secondary", size: "small" });
const createWideButton = (name: string) =>
  h("acme-button", { class: name, variant: "secondary", "full-width": true });

/** Two joined arrows beside the heading's own, or on a phone two buttons with words, which fingers find more easily. */
function createMovers(move: (which: typeof goOn) => void) {
  const listen = (button: HTMLElement, which: typeof goOn) => {
    button.addEventListener("click", () => move(which));
    return button;
  };
  if (isPhone()) {
    return h(
      "div",
      { class: "movers" },
      listen(createWideButton("previous"), goBack),
      listen(createWideButton("next"), goOn),
    );
  }
  // The styles join the two. The design system's group (0.3.3) measures its buttons so often that each card takes five times as long (RES-006).
  // One tooltip serves both, and takes the words of the one that is meant.
  const movers = h(
    "acme-tooltip",
    { class: "movers", side: "bottom" },
    h(
      "div",
      { class: "joined" },
      listen(createArrow("previous"), goBack),
      listen(createArrow("next"), goOn),
    ),
  );
  tellPointed(movers, (path) =>
    path.find((each) => each.localName === "acme-icon-button")?.getAttribute("aria-label"),
  );
  return movers;
}

const showIcon = (button: HTMLElement, icon: string) =>
  keyedParts(
    button,
    [icon],
    () => icon,
    () => h(icon),
  );

/** Puts the buttons where they belong: over the heading, or on a phone at the end of the steps. */
function placeMovers(root: HTMLElement, actions: TodoActions) {
  const old = root.querySelector(".movers");
  if (old && (old.localName === "div") === isPhone()) {
    return;
  }
  old?.remove();
  const movers = createMovers((which) => {
    const todo = noted(shows, root);
    actions.move(todo.id, which(todo) ?? []);
  });
  (isPhone() ? root : part(root, ".steps-head")).append(movers);
}

/** In the detail view the steps start open, and a step says what blocks it. A card leaves that to its badge. */
export function createSteps(actions: TodoActions, inDetail: boolean) {
  const stepper = h("acme-steps", { orientation: "vertical", "aria-label": "Steps" });
  const root = h(
    "acme-collapsible",
    { class: "steps", expanded: inDetail },
    // A button can't hold others, so the arrows stand over the heading, not in it.
    h(
      "div",
      { class: "steps-head" },
      h(
        "acme-collapsible-trigger",
        {},
        h(
          "acme-text",
          { as: "span", truncate: true, class: "step-line" },
          h("span", { class: "section-name" }),
          " ",
          h("span", { class: "text" }),
        ),
      ),
    ),
    inDetail && h("acme-text", { class: "why", color: "var(--text-2)" }),
    h("acme-collapsible-content", {}, stepper),
  );
  const now = () => noted(shows, root);
  // The list decides which step is active, so the stepper only asks.
  stepper.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value: number }>).detail;
    if (action !== "step") {
      return;
    }
    event.preventDefault();
    actions.move(now().id, jump(now(), value) ?? []);
  });
  // Most cards stay closed, so the stepper is drawn only while it is open.
  root.addEventListener("acme-expanded-change", () => {
    if (!inDetail) {
      if ((root as HTMLElement & { expanded: boolean }).expanded) {
        opened.add(now().id);
      } else {
        opened.delete(now().id);
      }
    }
    actions.draw();
  });
  placers.set(root, () => placeMovers(root, actions));
  return root;
}

function updateStepper(stepper: HTMLElement, todo: WorkedTodo, active: number) {
  keyedParts(
    stepper,
    [...todo.steps.entries()],
    ([index]) => String(index),
    () => h("acme-step", {}, h("acme-step-trigger")),
    (element, [index, step]) => {
      const mark = element as HTMLElement & { completed: boolean; disabled: boolean };
      setAttribute(mark, "value", step.id);
      mark.completed = step.done;
      mark.disabled = !jump(todo, index);
      setText(part(mark, "acme-step-trigger"), step.text);
    },
  );
  (stepper as HTMLElement & { value: number }).value = active;
}

export function updateSteps(root: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => root.querySelector(selector) as Button;
  const why = root.querySelector(".why") as HTMLElement | null;
  if (!why && shows.get(root)?.id !== todo.id) {
    (root as HTMLElement & { expanded: boolean }).expanded = opened.has(todo.id);
  }
  shows.set(root, todo);
  const step = activeStep(todo);
  root.hidden = !step;
  if (!step) {
    return;
  }
  const active = todo.steps.indexOf(step);
  const count = todo.steps.length;

  setText(find(".section-name"), `Step ${active + 1} of ${count}${step.done ? ", done" : ""}`);
  setText(find(".text"), step.text);

  if (why) {
    const { openBlockers } = step;
    why.hidden = !openBlockers.length;
    fill(
      why,
      [openBlockers, openBlockers.map((id) => context.names.get(id))],
      "Blocked by ",
      ...inWords(openBlockers.map((id) => linkToTodo(id, context.names))),
    );
  }

  noted(placers, root)();
  // Until a step is saved, a second click would also take the one after it.
  const saving = todo.steps.filter(({ id }) => context.saving.has(keyOf({ id, fact: "done" })));
  const buttons = { previous: find(".previous"), next: find(".next") };
  buttons.previous.disabled = !goBack(todo);
  buttons.next.disabled = !goOn(todo);
  buttons.previous.loading = saving.some(({ done }) => !done);
  buttons.next.loading = saving.some(({ done }) => done);
  // The last step finishes the to-do, and the button says so before it does.
  const isLast = todo.steps.filter((each) => !each.done).length === 1;
  if (isPhone()) {
    setText(buttons.previous, "Previous step");
    setText(buttons.next, isLast ? "Complete to-do" : "Next step");
  } else {
    showIcon(buttons.previous, "acme-chevron-left-icon");
    setAttribute(buttons.previous, "aria-label", "Go back a step");
    showIcon(buttons.next, isLast ? "acme-check-icon" : "acme-chevron-right-icon");
    setAttribute(
      buttons.next,
      "aria-label",
      isLast ? "Complete this step and the to-do" : "Complete this step",
    );
  }
  // A button that turns off under the focus hands it on, but never to the one that takes the last click back.
  if (buttons.next.disabled && buttons.next === document.activeElement) {
    find("acme-collapsible-trigger").focus();
  }
  if (buttons.previous.disabled && buttons.previous === document.activeElement) {
    (buttons.next.disabled ? find("acme-collapsible-trigger") : buttons.next).focus();
  }
  if ((root as HTMLElement & { expanded: boolean }).expanded) {
    updateStepper(find("acme-steps"), todo, active);
  }
}
