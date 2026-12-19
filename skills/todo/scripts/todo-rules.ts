/**
 * What follows from a list's facts. One copy serves both sides: the scripts
 * import this file, and the page carries it. It uses only the language itself.
 */
import type { Step, Tick, Todo } from "./list";

export const STATUSES = ["To do", "In progress", "Waiting", "Blocked", "Done"] as const;
export type Status = (typeof STATUSES)[number];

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

/** What has to be done before a step: its to-do's blockers and its own. */
export const stepBlockers = (todo: Todo, step: Step) => [...todo.blockedBy, ...step.blockedBy];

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
      openBlockers: step.done ? [] : stillOpen(stepBlockers(todo, step)),
    }));
    const open = steps.filter((step) => !step.done);
    const nextStep = open.find((step) => !step.openBlockers.length) ?? open[0];
    const openBlockers = isDone(todo) ? [] : stillOpen(todo.blockedBy);
    return { ...todo, steps, openBlockers, nextStep, status: statusOf(todo, nextStep) };
  });
}

/** The to-do that an ID belongs to, its own or a step's. */
export const todoOf = (id: string) => id.split(".")[0]!;

/** The other to-dos that still hold up a to-do or one of its steps. */
export const otherBlockers = (todo: WorkedTodo) =>
  new Set(todo.steps.flatMap((step) => step.openBlockers).map(todoOf).filter((id) => id !== todo.id));

/** The to-dos that wait for each to-do, by ID. */
export function neededFor(todos: WorkedTodo[]): Map<string, string[]> {
  const waiting = new Map<string, string[]>();
  for (const todo of todos) {
    for (const blocker of otherBlockers(todo)) waiting.set(blocker, [...(waiting.get(blocker) ?? []), todo.id]);
  }
  return waiting;
}

/**
 * The order to do things in: the most urgent first, and whatever blocks a to-do
 * before it. A blocker is as urgent as the most urgent to-do that waits for it.
 */
export function orderOf(todos: WorkedTodo[]): string[] {
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const waiting = neededFor(todos);

  const urgency = (id: string, seen = new Set<string>()): string => {
    if (seen.has(id)) return "~";
    seen.add(id);
    const todo = byId.get(id);
    const own = todo ? `${todo.priority} ${todo.due || "9999"}` : "~";
    return [own, ...(waiting.get(id) ?? []).map((other) => urgency(other, seen))].toSorted()[0]!;
  };
  const left = todos
    .map((todo) => ({ todo, urgency: urgency(todo.id) }))
    .toSorted((a, b) => a.urgency.localeCompare(b.urgency) || a.todo.id.localeCompare(b.todo.id))
    .map(({ todo }) => todo);

  const order: string[] = [];
  while (left.length) {
    const isFree = (todo: WorkedTodo) => [...otherBlockers(todo)].every((id) => order.includes(id) || !byId.has(id));
    // Two to-dos can each need one step of the other. Then the more urgent one goes first.
    const next = left.findIndex(isFree);
    order.push(left.splice(Math.max(next, 0), 1)[0]!.id);
  }
  return order;
}
