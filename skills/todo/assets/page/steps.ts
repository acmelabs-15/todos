/**
 * The steps of a to-do, the same on a card and in a detail. One step is the
 * shown one. The line names it, the buttons act on it, and the stepper marks it.
 */
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import type { DrawContext, TodoActions } from "./card";
import { fill, h, setText } from "./dom";
import { inWords, linkToTodo } from "./marks";

/** The step that a person moved to, or else the next step. A to-do that is done shows its last one. */
export function shownStep(todo: WorkedTodo, chosen?: string): WorkedStep {
  return todo.steps.find((step) => step.id === chosen) ?? todo.nextStep ?? todo.steps.at(-1)!;
}

type Button = HTMLElement & { disabled: boolean; loading: boolean };

/** The to-do that each section shows now. Its buttons stay while it changes. */
const shows = new WeakMap<HTMLElement, { todo: WorkedTodo; shown: number }>();

/** In the detail view the steps start open, and a step says what blocks it. A card leaves that to its badge. */
export function createSteps(actions: TodoActions, inDetail: boolean) {
  const move = (by: number) => () => {
    const { todo, shown } = shows.get(root)!;
    actions.show(todo.steps[shown + by]!.id);
  };
  const mover = (name: string, icon: string, by: number) => {
    const button = h("acme-icon-button", { class: name.toLowerCase(), variant: "secondary", size: "small", "aria-label": `${name} step` }, h(icon));
    button.addEventListener("click", move(by));
    return h("acme-tooltip", { content: `${name} step`, side: "bottom" }, button);
  };
  const finish = h("acme-button", { class: "finish", size: "small" });
  finish.addEventListener("click", () => {
    const { todo, shown } = shows.get(root)!;
    actions.tick(todo.steps[shown]!.id, !todo.steps[shown]!.done);
  });
  const line = () => h("span", { class: "step-line" }, h("span", { class: "section-name" }), " ", h("span", { class: "text" }));

  const stepper = h("acme-steps", { orientation: "vertical", "aria-label": "Steps" });
  stepper.addEventListener("acme-change", (event) => actions.show(shows.get(root)!.todo.steps[(event as CustomEvent<{ value: number }>).detail.value]!.id));

  // The buttons stand above the stepper, so that they stay in place when it opens.
  const root = h("acme-collapsible", { class: "steps", expanded: inDetail },
    h("acme-collapsible-trigger", {}, line()),
    h("acme-text", { class: "only" }, line()),
    inDetail && h("acme-text", { class: "why", color: "var(--text-2)" }),
    h("acme-h-stack", { class: "step-buttons", gap: "8px" }, finish, mover("Previous", "acme-chevron-left-icon", -1), mover("Next", "acme-chevron-right-icon", 1)),
    h("acme-collapsible-content", {}, stepper),
  );
  // Most cards stay closed, so the stepper is drawn only while it is open.
  root.addEventListener("acme-expanded-change", actions.draw);
  return root;
}

function updateStepper(stepper: HTMLElement, steps: WorkedStep[], shown: number) {
  const kept = new Set(steps.map((step) => step.id));
  for (const mark of stepper.querySelectorAll("acme-step")) if (!kept.has(mark.getAttribute("value")!)) mark.remove();
  for (const step of steps) {
    const mark = (stepper.querySelector(`acme-step[value="${step.id}"]`) ??
      stepper.appendChild(h("acme-step", { value: step.id }, h("acme-step-trigger")))) as HTMLElement & { completed: boolean };
    mark.completed = step.done;
    setText(mark.firstElementChild!, step.text);
  }
  (stepper as HTMLElement & { value: number }).value = shown;
}

export function updateSteps(root: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => root.querySelector(selector) as Button;
  const step = shownStep(todo, context.shown.get(todo.id));
  const shown = todo.steps.indexOf(step);
  const count = todo.steps.length;
  shows.set(root, { todo, shown });

  find("acme-collapsible-trigger").hidden = find("acme-collapsible-content").hidden = count < 2;
  find(".only").hidden = count > 1;
  const line = find(count > 1 ? "acme-collapsible-trigger" : ".only");
  setText(line.querySelector(".section-name")!, `Step ${shown + 1} of ${count}${step.done ? ", done" : ""}`);
  setText(line.querySelector(".text")!, step.text);

  const { openBlockers } = step;
  const why = root.querySelector(".why") as HTMLElement | null;
  if (why) {
    why.hidden = !openBlockers.length;
    fill(why, [openBlockers, openBlockers.map((id) => context.names.get(id))], "Blocked by ", ...inWords(openBlockers.map((id) => linkToTodo(id, context.names))));
  }

  const finish = find(".finish");
  fill(finish, step.done, h(step.done ? "acme-undo-icon" : "acme-check-icon", { slot: "start" }), step.done ? "Reopen step" : "Complete step");
  finish.setAttribute("aria-label", `${step.done ? "Reopen" : "Complete"} step: ${step.text}`);
  finish.setAttribute("variant", step.done ? "secondary" : "default");
  // Only another to-do turns the button off. The page can't know when something outside the list is settled.
  finish.disabled = openBlockers.length > 0;
  // Until a tick is saved, a second click would finish the step that came into its place.
  finish.loading = todo.steps.some(({ id }) => context.saving.has(id));
  for (const [name, off] of [[".previous", shown === 0], [".next", shown === count - 1]] as const) {
    find(name).disabled = off;
    find(name).hidden = count < 2;
  }
  // A button that turns off under the focus hands it to the next one that works.
  const buttons = [".finish", ".previous", ".next"].map(find);
  if (buttons.some((button) => button.disabled && button === document.activeElement)) buttons.find((button) => !button.disabled && !button.hidden)?.focus();
  if (count > 1 && (root as HTMLElement & { expanded: boolean }).expanded) updateStepper(find("acme-steps"), todo.steps, shown);
}
