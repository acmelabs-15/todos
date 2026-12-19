/** All steps of a to-do as a stepper: the one way the page shows them together, on a card and in a detail. */
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import type { DrawContext, TodoActions } from "./card";
import { fill, h, setText } from "./dom";
import { linksToTodos } from "./marks";

export const createStepper = () =>
  h("acme-steps", { orientation: "vertical", "aria-label": "Steps" }, h("p", { slot: "completed" }, "Every step is done."));

function createPanel(step: WorkedStep, actions: TodoActions) {
  const button = h("acme-button", { size: "small" });
  button.addEventListener("click", () => actions.tick(step.id, button.dataset.done !== "true"));
  return h("acme-step-content", { slot: "panels", value: step.id }, h("p", { class: "text" }), h("p", { class: "why" }), button);
}

function updatePanel(panel: HTMLElement, step: WorkedStep, context: DrawContext) {
  setText(panel.querySelector(".text")!, step.text);
  const why = panel.querySelector(".why") as HTMLElement;
  why.hidden = !step.openBlockers.length;
  fill(why, [step.openBlockers, step.openBlockers.map((id) => context.names.get(id))], "Blocked by: ", ...linksToTodos(step.openBlockers, context.names));
  const button = panel.querySelector("acme-button") as HTMLElement & { disabled: boolean; loading: boolean };
  button.dataset.done = String(step.done);
  setText(button, step.done ? "Mark not done" : "Mark done");
  button.setAttribute("variant", step.done ? "secondary" : "default");
  button.disabled = step.openBlockers.length > 0;
  button.loading = context.saving.has(step.id);
}

/** Steps owns the choice of a step. The page moves it only to another to-do, or on to the next step after a tick. */
export function updateStepper(steps: HTMLElement, todo: WorkedTodo, context: DrawContext, actions: TodoActions) {
  const kept = new Set(todo.steps.map((step) => step.id));
  for (const part of steps.querySelectorAll("acme-step, acme-step-content")) if (!kept.has(part.getAttribute("value")!)) part.remove();
  for (const step of todo.steps) {
    if (!steps.querySelector(`acme-step[value="${step.id}"]`)) {
      steps.append(h("acme-step", { value: step.id }, h("acme-step-trigger")), createPanel(step, actions));
    }
    const mark = steps.querySelector(`acme-step[value="${step.id}"]`) as HTMLElement & { completed: boolean };
    mark.completed = step.done;
    setText(mark.querySelector("acme-step-trigger")!, step.text);
    updatePanel(steps.querySelector(`acme-step-content[value="${step.id}"]`)!, step, context);
  }
  const next = todo.nextStep ? todo.steps.findIndex((step) => step.id === todo.nextStep!.id) : todo.steps.length;
  const moved = `${todo.id} ${todo.steps.map((step) => Number(step.done)).join("")}`;
  if (steps.dataset.moved !== moved) {
    steps.dataset.moved = moved;
    (steps as HTMLElement & { value: number }).value = next;
  }
}
