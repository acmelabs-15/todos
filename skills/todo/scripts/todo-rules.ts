/**
 * The rules that turn a list's stored cells into its state.
 *
 * One copy serves both sides: the scripts import this file, and the page
 * carries it inline. It uses nothing but the language itself.
 */
import type { Status, Step, Tick, Todo } from "./list";

export interface WorkedStep extends Step {
  openBlockers: string[];
}

export interface WorkedTodo extends Todo {
  openBlockers: string[];
  steps: WorkedStep[];
}

/** Removes the note that names a next step's blockers. */
const withoutBlockers = (text: string) => text.replace(/\s*\(blocked by [^)]*\)\s*$/, "");

const withBlockers = (text: string, blockers: string[]) =>
  blockers.length ? `${text} (blocked by ${blockers.join(", ")})` : text;

/** The status a to-do's steps give it. Waiting is set by hand, so it stays until all steps are done. */
function rollUp(todo: Todo): Status {
  if (!todo.steps.length) return todo.status;
  const done = todo.steps.filter((step) => step.done).length;
  if (done === todo.steps.length) return "Done";
  if (todo.status === "Waiting") return "Waiting";
  return done ? "In progress" : "To do";
}

function findNextStep(todo: WorkedTodo): string {
  if (todo.status === "Done") return "";
  const open = todo.steps.filter((step) => !step.done);
  const next = open.find((step) => !step.openBlockers.length) ?? open[0];
  if (next) return withBlockers(`${next.id} ${next.text}`, next.openBlockers);
  const text = withoutBlockers(todo.nextStep);
  return text && withBlockers(text, todo.openBlockers);
}

/** Puts ticks on a copy of the to-dos. A to-do without steps is ticked by its own ID. */
function applyTicks(todos: Todo[], ticks: Tick[]): Todo[] {
  const done = new Map(ticks.map((tick) => [tick.id, tick.done]));
  return todos.map((todo) => {
    const steps = todo.steps.map((step) => ({ ...step, done: done.get(step.id) ?? step.done }));
    if (steps.length || !done.has(todo.id)) return { ...todo, steps };
    if (done.get(todo.id)) return { ...todo, steps, status: "Done" };
    return { ...todo, steps, status: todo.status === "Done" ? "To do" : todo.status };
  });
}

/**
 * Works out each to-do's status, next step and open blockers, with the ticks
 * that wait to be synced already applied. Returns new to-dos, in the same order.
 */
export function workOut(todos: Todo[], ticks: Tick[] = []): WorkedTodo[] {
  const ticked = applyTicks(todos, ticks).map((todo) => ({ ...todo, status: rollUp(todo) }));
  const finished = new Set(
    ticked.flatMap((todo) => [
      ...(todo.status === "Done" ? [todo.id] : []),
      ...todo.steps.filter((step) => step.done).map((step) => step.id),
    ]),
  );
  const stillOpen = (ids: string[]) => [...new Set(ids)].filter((id) => !finished.has(id));
  return ticked.map((todo) => {
    const steps = todo.steps.map((step) => ({
      ...step,
      openBlockers: step.done ? [] : stillOpen([...todo.blockedBy, ...step.blockedBy]),
    }));
    const openBlockers = todo.status === "Done" ? [] : stillOpen(todo.blockedBy);
    const worked = { ...todo, steps, openBlockers };
    return { ...worked, nextStep: findNextStep(worked) };
  });
}
