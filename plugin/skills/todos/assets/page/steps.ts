/**
 * The steps of a to-do, as a stepper that opens and closes. In the list and in the
 * detail view the heading names the active step and has the buttons to go back and
 * on. A card of the Status view is small: it says how many steps are done, and the
 * buttons stand under the steps.
 */
import { keyOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { DrawContext, TodoActions } from "./context";
import { h, isPhone, keyedParts, noted, part, setAttribute, setText } from "./dom";
import { activeStep, jump, next as goOn, previous as goBack } from "./moves";
import { tellPointed } from "./tooltips";

type Button = HTMLElement & { disabled: boolean; loading: boolean };
type Toggle = HTMLElement & { expanded: boolean };

type Section = {
  /** What opens and closes it, and knows whether it is open. */
  toggle: Toggle;
  /** A card shows another to-do once its own scrolls away, and brings back what was open. */
  isOnCard: boolean;
  /** Puts its parts where they belong, and hands back what holds them. */
  place: () => HTMLElement;
  /** The to-do that it shows now. */
  todo?: WorkedTodo;
};
const sections = new WeakMap<HTMLElement, Section>();
/** The to-dos whose steps are open on their cards. */
const opened = new Set<string>();

function shownIn(root: HTMLElement) {
  const { todo } = noted(sections, root);
  if (!todo) {
    throw new Error("These steps show no to-do yet");
  }
  return todo;
}

const createArrow = (name: string) =>
  h("acme-icon-button", { class: name, variant: "secondary", size: "small" });
const createWideButton = (name: string) =>
  h("acme-button", { class: name, variant: "secondary", "full-width": true });

type Which = typeof goOn;

const listen = (button: HTMLElement, which: Which, move: (which: Which) => void) => {
  button.addEventListener("click", () => move(which));
  return button;
};

/** Two joined arrows. */
function createArrows(move: (which: Which) => void) {
  // The styles join the two. The design system's group (0.3.3) measures its buttons so often that each card takes five times as long (RES-006).
  // One tooltip serves both, and takes the words of the one that is meant.
  const movers = h(
    "acme-tooltip",
    { class: "movers", side: "bottom" },
    h(
      "div",
      { class: "joined" },
      listen(createArrow("previous"), goBack, move),
      listen(createArrow("next"), goOn, move),
    ),
  );
  tellPointed(movers, (path) =>
    path.find((each) => each.localName === "acme-icon-button")?.getAttribute("aria-label"),
  );
  return movers;
}

/** Two buttons with words, which fingers find more easily. */
const createWideButtons = (move: (which: Which) => void) =>
  h(
    "div",
    { class: "movers" },
    listen(createWideButton("previous"), goBack, move),
    listen(createWideButton("next"), goOn, move),
  );

/** Goes to another step of the to-do that a section shows now. */
const mover = (root: HTMLElement, actions: TodoActions) => (which: Which) => {
  const todo = shownIn(root);
  actions.move(todo.id, which(todo) ?? []);
};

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
    return root;
  }
  old?.remove();
  if (isPhone()) {
    root.append(createWideButtons(mover(root, actions)));
  } else {
    part(root, ".steps-head").append(createArrows(mover(root, actions)));
  }
  return root;
}

const isOpen = (root: HTMLElement) => noted(sections, root).toggle.expanded;

/** The list decides which step is active, so the stepper only asks. */
function createStepper(root: HTMLElement, actions: TodoActions) {
  const stepper = h("acme-steps", { orientation: "vertical", "aria-label": "Steps" });
  stepper.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value: number }>).detail;
    if (action !== "step") {
      return;
    }
    event.preventDefault();
    const todo = shownIn(root);
    actions.move(todo.id, jump(todo, value) ?? []);
  });
  return stepper;
}

/** Most cards stay closed, so the stepper is drawn only while it is open. */
function follow(root: HTMLElement, section: Section, actions: TodoActions) {
  sections.set(root, section);
  section.toggle.addEventListener("acme-expanded-change", () => {
    const { id } = shownIn(root);
    if (section.isOnCard && isOpen(root)) {
      opened.add(id);
    } else if (section.isOnCard) {
      opened.delete(id);
    }
    actions.draw();
  });
}

/** In the detail view the steps start open, and stay as the person left them from one to-do to the next. */
export function createSteps(actions: TodoActions, inDetail: boolean) {
  const content = h("acme-collapsible-content");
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
    content,
  );
  content.append(createStepper(root, actions));
  follow(
    root,
    { toggle: root as Toggle, isOnCard: !inDetail, place: () => placeMovers(root, actions) },
    actions,
  );
  return root;
}

/** The facts of a card in the Status view. How many steps are done stands between them, and opens the steps under them. */
export function createBoardSteps(actions: TodoActions, due: HTMLElement, priority: HTMLElement) {
  const steps = h("div");
  const show = h("acme-show", { "aria-label": "Steps" });
  // It comes back as it was, because the design system would keep every one that is thrown away in memory (RES-006).
  Object.assign(show, { renderContent: () => steps });
  const toggle = h("acme-show-more", { variant: "tertiary", size: "tiny" }, h("span"));
  toggle.ariaControlsElements = [show];
  const root = h(
    "div",
    { class: "board-steps" },
    h("div", { class: "board-card-facts" }, h("div", {}, due, toggle), priority),
    show,
  );
  // A board has many cards and few that were ever opened, so their steps are made when they are needed.
  const place = () => {
    if (!steps.firstElementChild) {
      steps.append(createStepper(root, actions), createArrows(mover(root, actions)));
    }
    return steps;
  };
  follow(root, { toggle: toggle as Toggle, isOnCard: true, place }, actions);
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

/** Notes which to-do a section shows. Another one on the same card brings its own state along. */
function turnTo(root: HTMLElement, todo: WorkedTodo) {
  const section = noted(sections, root);
  if (section.isOnCard && section.todo?.id !== todo.id) {
    section.toggle.expanded = opened.has(todo.id);
  }
  section.todo = todo;
}

function updateMovers(
  holder: HTMLElement,
  opener: HTMLElement,
  todo: WorkedTodo,
  saves: DrawContext["saving"],
) {
  const find = (selector: string) => holder.querySelector(selector) as Button;
  // Until a step is saved, a second click would also take the one after it.
  const saving = todo.steps.filter(({ id }) => saves.has(keyOf({ id, fact: "done" })));
  const buttons = { previous: find(".previous"), next: find(".next") };
  buttons.previous.disabled = !goBack(todo);
  buttons.next.disabled = !goOn(todo);
  buttons.previous.loading = saving.some(({ done }) => !done);
  buttons.next.loading = saving.some(({ done }) => done);
  // The last step finishes the to-do, and the button says so before it does.
  const isLast = todo.steps.filter((each) => !each.done).length === 1;
  if (buttons.next.localName === "acme-button") {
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
    opener.focus();
  }
  if (buttons.previous.disabled && buttons.previous === document.activeElement) {
    (buttons.next.disabled ? opener : buttons.next).focus();
  }
}

export function updateSteps(root: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  turnTo(root, todo);
  const step = activeStep(todo);
  root.hidden = !step;
  if (!step) {
    return;
  }
  const active = todo.steps.indexOf(step);
  const heading = `Step ${active + 1} of ${todo.steps.length}${step.done ? ", done" : ""}`;
  setText(part(root, ".section-name"), heading);
  setText(part(root, ".text"), step.text);
  noted(sections, root).place();
  updateMovers(root, part(root, "acme-collapsible-trigger"), todo, context.saving);
  if (isOpen(root)) {
    updateStepper(part(root, "acme-steps"), todo, active);
  }
}

/** How far a to-do is. */
export const progressOf = ({ steps }: WorkedTodo) =>
  `${steps.filter(({ done }) => done).length} of ${steps.length} steps`;

export function updateBoardSteps(root: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  turnTo(root, todo);
  const step = activeStep(todo);
  const toggle = part(root, "acme-show-more");
  toggle.hidden = !step;
  Object.assign(part(root, "acme-show"), { when: Boolean(step) && isOpen(root) });
  if (!step) {
    return;
  }
  setText(part(toggle, "span"), progressOf(todo));
  if (isOpen(root)) {
    const holder = noted(sections, root).place();
    updateMovers(holder, toggle, todo, context.saving);
    updateStepper(part(holder, "acme-steps"), todo, todo.steps.indexOf(step));
  }
}
