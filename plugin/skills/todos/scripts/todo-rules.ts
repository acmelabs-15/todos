/**
 * What follows from a list's facts. One copy serves both sides: the scripts
 * import this file, and the page carries it. It uses only the language itself.
 */
import type { Change, Link, Step, Todo } from "./list";

export const STATUSES = ["To do", "In progress", "Blocked", "Done"] as const;
export type Status = (typeof STATUSES)[number];

export type WorkedStep = {
  /** Its own blockers and its to-do's, without the ones that are done. */
  openBlockers: string[];
} & Step;

export type WorkedTodo = {
  status: Status;
  steps: WorkedStep[];
  openBlockers: string[];
  /** The first open step that nothing blocks, or else the first open step. */
  nextStep: WorkedStep | undefined;
} & Todo;

/** The IDs in a text that names several. */
export const ids = (text = "") =>
  text
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

const isDone = (todo: Todo) =>
  todo.steps.length ? todo.steps.every((step) => step.done) : todo.done;

/** The to-do that an ID belongs to, its own or a step's. */
export const todoOf = (id: string) => id.replace(/\..*$/su, "");

/** One name for each fact that can change, so that a newer change takes the place of an older one. */
export const keyOf = ({ id, fact }: Pick<Change, "id" | "fact">) => `${id}.${fact}`;

/** What a list says about the fact that a change is about. Nothing when the to-do or the step is not there. */
export function factOf(
  todos: Todo[],
  { id, fact }: Pick<Change, "id" | "fact">,
): Change["value"] | undefined {
  const todo = todos.find((each) => each.id === todoOf(id));
  if (!todo) {
    return undefined;
  }
  if (fact === "review") {
    return todo.review.join(", ");
  }
  if (fact === "blockedBy") {
    return [todo, ...todo.steps].find((item) => item.id === id)?.blockedBy.join(", ");
  }
  if (fact === "externalBlockers") {
    return JSON.stringify(todo.externalBlockers);
  }
  if (fact !== "done") {
    return todo[fact];
  }
  // With steps, only they can be done.
  return todo.steps.length ? todo.steps.find((step) => step.id === id)?.done : todo.done;
}

function applyChanges(todos: Todo[], changes: Change[]): Todo[] {
  const changed = new Map(changes.map((change) => [keyOf(change), change.value]));
  const now = <T>(id: string, fact: Change["fact"], value: T) =>
    (changed.get(`${id}.${fact}`) as T | undefined) ?? value;
  const blockers = ({ id, blockedBy }: { id: string; blockedBy: string[] }) =>
    ids(now(id, "blockedBy", blockedBy.join(", ")));
  return todos.map((todo) => ({
    ...todo,
    blockedBy: blockers(todo),
    externalBlockers: JSON.parse(
      now(todo.id, "externalBlockers", JSON.stringify(todo.externalBlockers)),
    ) as Link[],
    done: now(todo.id, "done", todo.done),
    started: now(todo.id, "started", todo.started),
    priority: now(todo.id, "priority", todo.priority),
    suggestion: now(todo.id, "suggestion", todo.suggestion),
    review: ids(now(todo.id, "review", todo.review.join(", "))),
    steps: todo.steps.map((step) => ({
      ...step,
      blockedBy: blockers(step),
      done: now(step.id, "done", step.done),
    })),
  }));
}

function statusOf(todo: Todo, openBlockers: string[]): Status {
  if (isDone(todo)) {
    return "Done";
  }
  if (todo.externalBlockers.length || openBlockers.length) {
    return "Blocked";
  }
  return todo.started || todo.steps.some((step) => step.done) ? "In progress" : "To do";
}

/** What has to be done before a step: its to-do's blockers and its own. */
export const stepBlockers = (todo: Todo, step: Step) => [...todo.blockedBy, ...step.blockedBy];

/**
 * Works out each to-do's status, next step and open blockers, with the changes
 * that are still being saved already applied. Returns new to-dos, in the same order.
 */
export function workOut(todos: Todo[], changes: Change[] = []): WorkedTodo[] {
  const current = applyChanges(todos, changes);
  const finished = new Set(
    current.flatMap((todo) => [
      ...(isDone(todo) ? [todo.id] : []),
      ...todo.steps.filter((step) => step.done).map((step) => step.id),
    ]),
  );
  const stillOpen = (blockers: string[]) =>
    [...new Set(blockers)].filter((id) => !finished.has(id));
  return current.map((todo) => {
    const steps = todo.steps.map((step) => ({
      ...step,
      openBlockers: step.done ? [] : stillOpen(stepBlockers(todo, step)),
    }));
    const open = steps.filter((step) => !step.done);
    const nextStep = open.find((step) => !step.openBlockers.length) ?? open[0];
    const openBlockers = isDone(todo) ? [] : stillOpen(todo.blockedBy);
    return {
      ...todo,
      steps,
      openBlockers,
      nextStep,
      status: statusOf(todo, nextStep?.openBlockers ?? openBlockers),
    };
  });
}

const otherTodos = (todo: Todo, blockers: string[]) =>
  new Set(blockers.map(todoOf).filter((id) => id !== todo.id));

/** The other to-dos that a to-do or one of its steps waits for, also the ones that are done. */
export const blockersOf = (todo: Todo) =>
  otherTodos(
    todo,
    [todo, ...todo.steps].flatMap((item) => item.blockedBy),
  );

/** The other to-dos that still hold up a to-do or one of its steps. */
export const openBlockersOf = (todo: WorkedTodo) =>
  otherTodos(
    todo,
    [todo, ...todo.steps].flatMap((item) => item.openBlockers),
  );

/** The to-dos that wait for each to-do, by ID. */
export function neededFor(todos: WorkedTodo[]): Map<string, string[]> {
  const waiting = new Map<string, string[]>();
  for (const todo of todos) {
    for (const blocker of openBlockersOf(todo)) {
      waiting.set(blocker, [...(waiting.get(blocker) ?? []), todo.id]);
    }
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
    if (seen.has(id)) {
      return "~";
    }
    seen.add(id);
    const todo = byId.get(id);
    let most = todo ? `${todo.priority} ${todo.due || "9999"}` : "~";
    for (const other of waiting.get(id) ?? []) {
      const theirs = urgency(other, seen);
      if (theirs < most) {
        most = theirs;
      }
    }
    return most;
  };
  const left = todos
    .map((todo) => ({ todo, urgency: urgency(todo.id) }))
    .toSorted((a, b) => a.urgency.localeCompare(b.urgency) || a.todo.id.localeCompare(b.todo.id))
    .map(({ todo }) => todo);

  const order: string[] = [];
  while (left.length) {
    const isFree = (todo: WorkedTodo) =>
      [...openBlockersOf(todo)].every((id) => order.includes(id) || !byId.has(id));
    // Two to-dos can each need one step of the other. Then the more urgent one goes first.
    const next = left.findIndex(isFree);
    order.push(...left.splice(Math.max(next, 0), 1).map((todo) => todo.id));
  }
  return order;
}
