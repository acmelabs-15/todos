/**
 * The steps of a to-do, the same on a card and in the detail view. The heading
 * names the active step and has the buttons to go back and on, and it opens a
 * stepper with all of them.
 */
import { keyOf, type WorkedTodo } from "../../scripts/todo-rules";
import type { DrawContext, TodoActions } from "./card";
import { fill, h, isPhone, setAttribute, setText } from "./dom";
import { inWords, linkToTodo } from "./marks";
import { activeStep, jump, next, previous } from "./moves";

type Button = HTMLElement & { disabled: boolean; loading: boolean };

/** The to-do that each section shows now. Its buttons stay while it changes. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();
/** The cards whose steps are open. A card that scrolls away and comes back is a new one. */
const opened = new Set<string>();
const placers = new WeakMap<HTMLElement, () => void>();

/** Two joined arrows beside the heading's own, or on a phone two buttons with words, which fingers find more easily. */
function createMovers(move: (which: typeof next) => void) {
  const listen = (button: HTMLElement, which: typeof next) => {
    button.addEventListener("click", () => move(which));
    return button;
  };
  if (isPhone()) {
    const button = (name: string) => h("acme-button", { class: name, variant: "secondary", "full-width": true });
    return h("div", { class: "movers" }, listen(button("previous"), previous), listen(button("next"), next));
  }
  const arrow = (name: string) => h("acme-icon-button", { class: name, variant: "secondary", size: "small" });
  // The styles join the two. The design system's group (0.3.3) measures its buttons so often that each card takes five times as long (RES-006).
  // One tooltip serves both, and takes the words of the one that is meant.
  const movers = h("acme-tooltip", { class: "movers", side: "bottom" },
    h("div", { class: "joined" }, listen(arrow("previous"), previous), listen(arrow("next"), next)));
  for (const kind of ["pointerover", "focusin"]) {
    movers.addEventListener(kind, (event) => {
      const label = (event.target as Element).closest("acme-icon-button")?.getAttribute("aria-label");
      if (label) setAttribute(movers, "content", label);
    }, { capture: true });
  }
  return movers;
}

/** Puts the buttons where they belong: over the heading, or on a phone at the end of the steps. */
function placeMovers(root: HTMLElement, actions: TodoActions) {
  const old = root.querySelector(".movers");
  if (old && (old.localName === "div") === isPhone()) return;
  old?.remove();
  const movers = createMovers((which) => {
    const todo = shows.get(root)!;
    actions.move(todo.id, which(todo) ?? []);
  });
  (isPhone() ? root : root.querySelector(".steps-head")!).append(movers);
}

/** In the detail view the steps start open, and a step says what blocks it. A card leaves that to its badge. */
export function createSteps(actions: TodoActions, inDetail: boolean) {
  const now = () => shows.get(root)!;
  const stepper = h("acme-steps", { orientation: "vertical", "aria-label": "Steps" });
  // The list decides which step is active, so the stepper only asks.
  stepper.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value: number }>).detail;
    if (action !== "step") return;
    event.preventDefault();
    actions.move(now().id, jump(now(), value) ?? []);
  });

  const root = h("acme-collapsible", { class: "steps", expanded: inDetail },
    // A button can't hold others, so the arrows stand over the heading, not in it.
    h("div", { class: "steps-head" },
      h("acme-collapsible-trigger", {},
        h("acme-text", { as: "span", truncate: true, class: "step-line" }, h("span", { class: "section-name" }), " ", h("span", { class: "text" })))),
    inDetail && h("acme-text", { class: "why", color: "var(--text-2)" }),
    h("acme-collapsible-content", {}, stepper),
  );
  // Most cards stay closed, so the stepper is drawn only while it is open.
  root.addEventListener("acme-expanded-change", () => {
    if (!inDetail) opened[(root as HTMLElement & { expanded: boolean }).expanded ? "add" : "delete"](now().id);
    actions.draw();
  });
  placers.set(root, () => placeMovers(root, actions));
  return root;
}

function updateStepper(stepper: HTMLElement, todo: WorkedTodo, active: number) {
  const kept = new Set(todo.steps.map((step) => step.id));
  for (const mark of stepper.querySelectorAll("acme-step")) if (!kept.has(mark.getAttribute("value")!)) mark.remove();
  todo.steps.forEach((step, index) => {
    const mark = (stepper.querySelector(`acme-step[value="${step.id}"]`) ??
      stepper.appendChild(h("acme-step", { value: step.id }, h("acme-step-trigger")))) as HTMLElement & { completed: boolean; disabled: boolean };
    mark.completed = step.done;
    mark.disabled = !jump(todo, index);
    setText(mark.firstElementChild!, step.text);
  });
  (stepper as HTMLElement & { value: number }).value = active;
}

export function updateSteps(root: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => root.querySelector(selector) as Button;
  if (!shows.has(root) && opened.has(todo.id)) root.toggleAttribute("expanded", true);
  shows.set(root, todo);
  const step = activeStep(todo);
  root.hidden = !step;
  if (!step) return;
  const active = todo.steps.indexOf(step);
  const count = todo.steps.length;

  setText(find(".section-name"), `Step ${active + 1} of ${count}${step.done ? ", done" : ""}`);
  setText(find(".text"), step.text);

  const why = root.querySelector(".why") as HTMLElement | null;
  if (why) {
    const { openBlockers } = step;
    why.hidden = !openBlockers.length;
    fill(why, [openBlockers, openBlockers.map((id) => context.names.get(id))], "Blocked by ", ...inWords(openBlockers.map((id) => linkToTodo(id, context.names))));
  }

  placers.get(root)!();
  // Until a step is saved, a second click would also take the one after it.
  const saving = todo.steps.filter(({ id }) => context.saving.has(keyOf({ id, fact: "done" })));
  const buttons = { previous: find(".previous"), next: find(".next") };
  buttons.previous.disabled = !previous(todo);
  buttons.next.disabled = !next(todo);
  buttons.previous.loading = saving.some(({ done }) => !done);
  buttons.next.loading = saving.some(({ done }) => done);
  // The last step finishes the to-do, and the button says so before it does.
  const isLast = todo.steps.filter((each) => !each.done).length === 1;
  if (isPhone()) {
    setText(buttons.previous, "Previous step");
    setText(buttons.next, isLast ? "Complete" : "Next step");
  } else {
    fill(buttons.previous, "back", h("acme-chevron-left-icon"));
    setAttribute(buttons.previous, "aria-label", "Go back a step");
    fill(buttons.next, isLast, h(isLast ? "acme-check-icon" : "acme-chevron-right-icon"));
    setAttribute(buttons.next, "aria-label", isLast ? "Complete the last step" : "Complete this step");
  }
  // A button that turns off under the focus hands it on, but never to the one that takes the last click back.
  if (buttons.next.disabled && buttons.next === document.activeElement) find("acme-collapsible-trigger").focus();
  if (buttons.previous.disabled && buttons.previous === document.activeElement) (buttons.next.disabled ? find("acme-collapsible-trigger") : buttons.next).focus();
  if ((root as HTMLElement & { expanded: boolean }).expanded) updateStepper(find("acme-steps"), todo, active);
}
