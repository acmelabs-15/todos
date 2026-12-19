/**
 * What follows from a list's facts. One copy serves both sides: the scripts
 * import this file, and the page carries it. It uses only the language itself.
 */
import type { Step, Tick, Todo } from "./list";

export type Status = "To do" | "In progress" | "Waiting" | "Blocked" | "Done";

export interface WorkedStep extends Step {
  /** Its own blockers and its to-do's, without the ones that are done. */
  openBlockers: string[];
}

export interface WorkedTodo extends Todo {
  status: Status;
  steps: WorkedStep[];
  openBlockers: string[];
  /** The first open step that nothing blocks, or else the first open step. */
  nextStep: WorkedStep | undefined;
}

const isDone = (todo: Todo) => todo.steps.length > 0 && todo.steps.every((step) => step.done);

function applyTicks(todos: Todo[], ticks: Tick[]): Todo[] {
  const ticked = new Map(ticks.map((tick) => [tick.id, tick.done]));
  return todos.map((todo) => ({
    ...todo,
    steps: todo.steps.map((step) => ({ ...step, done: ticked.get(step.id) ?? step.done })),
  }));
}

function statusOf(todo: Todo, nextStep: WorkedStep | undefined): Status {
  if (isDone(todo)) return "Done";
  if (todo.waitingOn) return "Waiting";
  if (nextStep?.openBlockers.length) return "Blocked";
  return todo.steps.some((step) => step.done) ? "In progress" : "To do";
}

/**
 * Works out each to-do's status, next step and open blockers, with the ticks
 * that wait to be synced already applied. Returns new to-dos, in the same order.
 */
export function workOut(todos: Todo[], ticks: Tick[] = []): WorkedTodo[] {
  const current = applyTicks(todos, ticks);
  const finished = new Set(
    current.flatMap((todo) => [
      ...(isDone(todo) ? [todo.id] : []),
      ...todo.steps.filter((step) => step.done).map((step) => step.id),
    ]),
  );
  const stillOpen = (ids: string[]) => [...new Set(ids)].filter((id) => !finished.has(id));
  return current.map((todo) => {
    const steps = todo.steps.map((step) => ({
      ...step,
      openBlockers: step.done ? [] : stillOpen([...todo.blockedBy, ...step.blockedBy]),
    }));
    const open = steps.filter((step) => !step.done);
    const nextStep = open.find((step) => !step.openBlockers.length) ?? open[0];
    const openBlockers = isDone(todo) ? [] : stillOpen(todo.blockedBy);
    return { ...todo, steps, openBlockers, nextStep, status: statusOf(todo, nextStep) };
  });
}
