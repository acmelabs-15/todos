/** What a person can do with a to-do's steps and its status, as the changes it takes. */
import type { Change } from "../../scripts/list";
import { todoOf } from "../../scripts/todo-rules";
import type { Status, WorkedStep, WorkedTodo } from "../../scripts/todo-rules";

/** The step that a person is on: the next one to do, or the last one when all are done. */
export const activeStep = ({ steps, nextStep }: WorkedTodo) => nextStep ?? steps.at(-1);

const set = (entries: { id: string }[], value: boolean): Change[] =>
  entries.map(({ id }) => ({ id, fact: "done", value }));
const isOpen = (step: WorkedStep) => !step.done;

/** Whether these steps can be done together. A step may wait for another one of them, and for nothing else. */
const areFree = (steps: WorkedStep[]) =>
  steps.every(({ openBlockers }) =>
    openBlockers.every((id) => steps.some((step) => step.id === id)),
  );

/** Finishes the active step, and with the last one the to-do. Nothing when it is blocked or all are done. */
export function next({ nextStep }: WorkedTodo): Change[] | undefined {
  return nextStep && areFree([nextStep]) ? set([nextStep], true) : undefined;
}

/** Goes back a step, which is then no longer done. Nothing on the first one. */
export function previous({ steps, nextStep }: WorkedTodo): Change[] | undefined {
  const last = steps
    .slice(0, nextStep ? steps.indexOf(nextStep) : undefined)
    .findLast((step) => step.done);
  return last && set([last], false);
}

/** Makes a step the active one: the ones before it are done, and it and the ones after it are not. */
export function jump({ steps }: WorkedTodo, index: number): Change[] | undefined {
  const before = steps.slice(0, index).filter(isOpen);
  return areFree(before)
    ? [
        ...set(before, true),
        ...set(
          steps.slice(index).filter((step) => step.done),
          false,
        ),
      ]
    : undefined;
}

/** Done: every step that is left, at once. Nothing when it is done, or when another to-do blocks it. */
export function finish(todo: WorkedTodo): Change[] | undefined {
  if (todo.status === "Done") {
    return undefined;
  }
  if (!todo.steps.length) {
    return todo.openBlockers.length ? undefined : set([todo], true);
  }
  const open = todo.steps.filter(isOpen);
  return areFree(open) ? set(open, true) : undefined;
}

/** To do: no step is done, and nobody has started. */
export function startOver(todo: WorkedTodo): Change[] {
  const parts: (WorkedStep | WorkedTodo)[] = todo.steps.length ? todo.steps : [todo];
  const done = parts.filter((each) => each.done);
  return [
    ...set(done, false),
    ...(todo.started ? [{ id: todo.id, fact: "started", value: false } as const] : []),
  ];
}

/** In progress, at a step when the to-do was done. Without a step that is done, the doc has to say that it started. */
export function start(todo: WorkedTodo, index = todo.steps.length - 1): Change[] {
  const says = (hasDoneStep: boolean) =>
    hasDoneStep || todo.started ? [] : [{ id: todo.id, fact: "started", value: true } as const];
  if (todo.status !== "Done") {
    return says(todo.steps.some((step) => step.done));
  }
  const back = todo.steps.length ? jump(todo, index) : undefined;
  return [...(back ?? set([todo], false)), ...says(index > 0)];
}

/** What a new status takes: changes, or first a question that only a person can answer. */
export type Move = { changes: Change[] } | { asks: "blockers" | "step" };

/** What it takes to give a to-do a status. Nothing when it can't have it now. */
export function moveTo(todo: WorkedTodo, status: Status): Move | undefined {
  const isDone = todo.status === "Done";
  // Blockers are chosen, also again. A done to-do has to be opened first.
  if (status === "Blocked") {
    return isDone ? undefined : { asks: "blockers" };
  }
  if (status === todo.status) {
    return { changes: [] };
  }
  if (status === "Done") {
    const changes = finish(todo);
    return changes && { changes };
  }
  // Only blockers make a to-do Blocked, so it stays so until they are gone.
  if (todo.status === "Blocked") {
    return undefined;
  }
  if (status === "To do") {
    return { changes: startOver(todo) };
  }
  // Only the person knows how far back a done to-do goes.
  return isDone && todo.steps.length > 1 ? { asks: "step" } : { changes: start(todo) };
}

/** Asks the sync run to look at the to-dos that wait for one that is open again. */
export const review = (id: string, waiting: WorkedTodo[]): Change[] =>
  waiting.length ? [{ id, fact: "review", value: waiting.map((each) => each.id).join(", ") }] : [];

/** The IDs that are no longer done after these changes to a to-do, its own among them. Others can wait for each. */
export function openedBy(todo: WorkedTodo, changes: Change[]): string[] {
  const opened = changes.filter(({ fact, value }) => fact === "done" && !value).map(({ id }) => id);
  return opened.length && todo.status === "Done" ? [...new Set([todo.id, ...opened])] : opened;
}

export type Affected = {
  todo: WorkedTodo;
  /** Something on it is done or started, so it can start over. */
  hasProgress: boolean;
  /** The ones that wait for it in turn, once it starts over. */
  under: Affected[];
};

/** The to-dos that wait for something that is open again, and for the ones among them that start over too. Each stands once. */
export function affectedBy(
  todos: WorkedTodo[],
  opened: string[],
  resets: Set<string>,
  seen = new Set<string>(),
): Affected[] {
  const own = new Set(opened.map(todoOf));
  const waiting = todos.filter(
    (todo) =>
      !own.has(todo.id) &&
      !seen.has(todo.id) &&
      [todo, ...todo.steps].some(({ blockedBy }) => blockedBy.some((id) => opened.includes(id))),
  );
  for (const id of [...own, ...waiting.map((todo) => todo.id)]) {
    seen.add(id);
  }
  return waiting.map((todo) => {
    const over = startOver(todo);
    return {
      todo,
      hasProgress: over.length > 0,
      under: resets.has(todo.id) ? affectedBy(todos, openedBy(todo, over), resets, seen) : [],
    };
  });
}

/** The ones among them that nothing blocked before, and something does after a change. */
export const blockedAgain = (affected: Affected[], after: WorkedTodo[]) =>
  after.filter(
    ({ id, status }) =>
      status === "Blocked" &&
      affected.some(({ todo }) => todo.id === id && todo.status !== "Blocked"),
  );

export const everyone = (affected: Affected[]): WorkedTodo[] =>
  affected.flatMap(({ todo, under }) => [todo, ...everyone(under)]);

/**
 * What a sync run should look at after changes to a to-do: the ones that wait for
 * it when it is open again. One that is done again leaves nothing to look at.
 */
export function reviewAfter(
  { id }: WorkedTodo,
  affected: Affected[],
  after: WorkedTodo[],
  waiting: Change[],
): Change[] {
  const isDone = after.find((todo) => todo.id === id)?.status === "Done";
  const isAsked = waiting.some(
    (change) => change.id === id && change.fact === "review" && change.value,
  );
  return isDone && isAsked ? [{ id, fact: "review", value: "" }] : review(id, everyone(affected));
}
