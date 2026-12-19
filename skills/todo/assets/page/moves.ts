/** What a person can do with a to-do's steps and its status, as the changes it takes. */
import type { Change } from "../../scripts/list";
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";

/** The step that a person is on: the next one to do, or the last one when all are done. */
export const activeStep = ({ steps, nextStep }: WorkedTodo) => nextStep ?? steps.at(-1);

const set = (entries: { id: string }[], value: boolean): Change[] => entries.map(({ id }) => ({ id, fact: "done", value }));
const isOpen = (step: WorkedStep) => !step.done;

/** Whether these steps can be done together. A step may wait for another one of them, and for nothing else. */
const areFree = (steps: WorkedStep[]) => steps.every(({ openBlockers }) => openBlockers.every((id) => steps.some((step) => step.id === id)));

/** Finishes the active step, and with the last one the to-do. Nothing when it is blocked or all are done. */
export function next({ nextStep }: WorkedTodo): Change[] | undefined {
  return nextStep && areFree([nextStep]) ? set([nextStep], true) : undefined;
}

/** Goes back a step, which is then no longer done. Nothing on the first one. */
export function previous({ steps, nextStep }: WorkedTodo): Change[] | undefined {
  const last = steps.slice(0, nextStep ? steps.indexOf(nextStep) : undefined).findLast((step) => step.done);
  return last && set([last], false);
}

/** Makes a step the active one: the ones before it are done, and it and the ones after it are not. */
export function jump({ steps }: WorkedTodo, index: number): Change[] | undefined {
  const before = steps.slice(0, index).filter(isOpen);
  return areFree(before) ? [...set(before, true), ...set(steps.slice(index).filter((step) => step.done), false)] : undefined;
}

/** Done: every step that is left, at once. Nothing when it is done, or when another to-do blocks it. */
export function finish(todo: WorkedTodo): Change[] | undefined {
  if (todo.status === "Done") return undefined;
  if (!todo.steps.length) return todo.openBlockers.length ? undefined : set([todo], true);
  const open = todo.steps.filter(isOpen);
  return areFree(open) ? set(open, true) : undefined;
}

/** To do: no step is done, and nobody has started. */
export function startOver(todo: WorkedTodo): Change[] {
  const done = todo.steps.length ? todo.steps.filter((step) => step.done) : todo.done ? [todo] : [];
  return [...set(done, false), ...(todo.started ? [{ id: todo.id, fact: "started", value: false } as const] : [])];
}

/** In progress, at a step when the to-do was done. Without a step that is done, the doc has to say that it started. */
export function start(todo: WorkedTodo, index = todo.steps.length - 1): Change[] {
  const isDone = todo.status === "Done";
  const back = !isDone ? [] : todo.steps.length ? jump(todo, index)! : set([todo], false);
  const says = isDone ? index > 0 : todo.steps.some((step) => step.done);
  return [...back, ...(says || todo.started ? [] : [{ id: todo.id, fact: "started", value: true } as const])];
}

/** The IDs that are no longer done after these changes to a to-do, its own among them. Others can wait for each. */
export function openedBy(todo: WorkedTodo, changes: Change[]): string[] {
  const opened = changes.filter(({ fact, value }) => fact === "done" && !value).map(({ id }) => id);
  return opened.length && todo.status === "Done" ? [...new Set([todo.id, ...opened])] : opened;
}

export interface Affected {
  todo: WorkedTodo;
  /** Something on it is done or started, so it can start over. */
  hasProgress: boolean;
  /** The ones that wait for it in turn, once it starts over. */
  under: Affected[];
}

/** The to-dos that wait for something that is open again, and for the ones among them that start over too. Each stands once. */
export function affectedBy(todos: WorkedTodo[], opened: string[], resets: Set<string>, seen = new Set<string>()): Affected[] {
  const own = new Set(opened.map((id) => id.split(".")[0]!));
  const waiting = todos.filter((todo) =>
    !own.has(todo.id) && !seen.has(todo.id) && [todo, ...todo.steps].some(({ blockedBy }) => blockedBy.some((id) => opened.includes(id))));
  for (const { id } of [...own].map((id) => ({ id })).concat(waiting)) seen.add(id);
  return waiting.map((todo) => {
    const over = startOver(todo);
    return { todo, hasProgress: over.length > 0, under: resets.has(todo.id) ? affectedBy(todos, openedBy(todo, over), resets, seen) : [] };
  });
}

export const everyone = (affected: Affected[]): WorkedTodo[] => affected.flatMap(({ todo, under }) => [todo, ...everyone(under)]);
