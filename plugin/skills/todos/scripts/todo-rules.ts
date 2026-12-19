/**
 * What follows from a list's facts. One copy serves both sides: the scripts
 * import this file, and the page carries it. It uses only the language itself.
 */
import { PERSON } from "./list";
import type { Change, Entry, Priority, Step, Todo } from "./list";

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

/** Whether two values of a fact are the same one. */
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const inOrder = (steps: Step[]) => steps.toSorted((a, b) => a.order - b.order);

export const isDone = (todo: Todo) =>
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
  // With steps, only they can be done.
  if (fact === "done" && id === todo?.id && todo.steps.length) {
    return undefined;
  }
  const item = id === todo?.id ? todo : todo?.steps.find((step) => step.id === id);
  return (item as Partial<Record<string, Change["value"]>> | undefined)?.[fact];
}

function applyChanges(todos: Todo[], changes: Change[]): Todo[] {
  if (!changes.length) {
    return todos;
  }
  const changed = new Map<string, Record<string, unknown>>();
  for (const { id, fact, value } of changes) {
    changed.set(id, { ...changed.get(id), [fact]: value });
  }
  return todos.map((todo) => ({
    ...todo,
    ...changed.get(todo.id),
    steps: inOrder(todo.steps.map((step) => ({ ...step, ...changed.get(step.id) }))),
  }));
}

/** Where a to-do stands by itself. Whether something blocks it is not its own doing. */
export function ownStatus(todo: Todo): Exclude<Status, "Blocked"> {
  if (isDone(todo)) {
    return "Done";
  }
  return todo.started || todo.steps.some((step) => step.done) ? "In progress" : "To do";
}

/** What has to be done before a step: its to-do's blockers and its own. */
export const stepBlockers = (todo: Todo, step: Step) => [...todo.blockedBy, ...step.blockedBy];

/** Says which of some blockers are still open. One that the list doesn't have can never be done. */
export function openAmong(todos: Todo[]) {
  const finished = new Set(
    todos.flatMap((todo) => [
      ...(isDone(todo) ? [todo.id] : []),
      ...todo.steps.filter((step) => step.done).map((step) => step.id),
    ]),
  );
  return (blockers: string[]) => [...new Set(blockers)].filter((id) => !finished.has(id));
}

/** How each to-do and each step is called. */
export const namesOf = (todos: Todo[]) =>
  new Map(
    todos.flatMap((todo) => [
      [todo.id, todo.title] as const,
      ...todo.steps.map((step) => [step.id, step.text] as const),
    ]),
  );

const otherTodos = (own: string, blockers: string[]) =>
  new Set(blockers.map(todoOf).filter((id) => id !== own));

/** The other to-dos that block a to-do or one of its steps, also the ones that are done. */
export const blockersOf = (todo: Todo) =>
  otherTodos(
    todo.id,
    [todo, ...todo.steps].flatMap((item) => item.blockedBy),
  );

/**
 * The to-dos that a to-do blocks and that somebody worked on before a person opened
 * it again, or before whichever entries `counts` picks. What they did there can be wrong now, so Claude has a look (DEC-055).
 * An action on such a to-do since, also the same one, says that this has happened.
 */
export function toCheck(
  todos: Todo[],
  todo: Todo,
  counts = ({ by }: Entry) => by === PERSON,
): string[] {
  const isOpen = new Set(openAmong(todos)([todo.id, ...todo.steps.map(({ id }) => id)]));
  const opened = new Map<string, number>();
  for (const { at, changed } of todo.history.filter(counts)) {
    for (const [id, facts] of Object.entries(changed)) {
      if (facts.done?.[0] === true && isOpen.has(id)) {
        // With a step, its to-do is open again too.
        for (const each of [id, todo.id].filter((name) => !opened.has(name))) {
          opened.set(each, Date.parse(at));
        }
      }
    }
  }
  return todos
    .filter((other) => other.id !== todo.id && ownStatus(other) !== "To do")
    .filter(({ blockedBy, steps, history: [newest] }) =>
      [...blockedBy, ...steps.flatMap((step) => step.blockedBy)].some(
        (id) => (opened.get(id) ?? 0) > Date.parse(newest?.at ?? ""),
      ),
    )
    .map(({ id }) => id);
}

/** The other to-dos that still hold up a to-do or one of its steps. Any of them makes it Blocked. */
export const openBlockersOf = (todo: Pick<WorkedTodo, "id" | "openBlockers" | "steps">) =>
  otherTodos(
    todo.id,
    [todo, ...todo.steps].flatMap((item) => item.openBlockers),
  );

/**
 * Works out each to-do's status, next step and open blockers, with the changes
 * that are still being saved already applied. Returns new to-dos, in the same order.
 */
export function workOut(todos: Todo[], changes: Change[] = []): WorkedTodo[] {
  const current = applyChanges(todos, changes);
  const stillOpen = openAmong(current);
  return current.map((todo) => {
    const steps = todo.steps.map((step) => ({
      ...step,
      openBlockers: step.done ? [] : stillOpen(stepBlockers(todo, step)),
    }));
    const open = steps.filter((step) => !step.done);
    const nextStep = open.find((step) => !step.openBlockers.length) ?? open[0];
    const openBlockers = isDone(todo) ? [] : stillOpen(todo.blockedBy);
    const isBlocked = openBlockersOf({ id: todo.id, openBlockers, steps }).size > 0;
    return {
      ...todo,
      steps,
      openBlockers,
      nextStep,
      status: isBlocked ? "Blocked" : ownStatus(todo),
    };
  });
}

/** The to-dos that each to-do still blocks, by ID. */
export function blockedByEach(todos: WorkedTodo[]): Map<string, string[]> {
  const waiting = new Map<string, string[]>();
  for (const todo of todos) {
    for (const blocker of openBlockersOf(todo)) {
      waiting.set(blocker, [...(waiting.get(blocker) ?? []), todo.id]);
    }
  }
  return waiting;
}

/** How urgent each to-do is, as text that sorts: its priority, then its due date. A blocker is as urgent as the most urgent to-do that it blocks. */
function urgenciesOf(todos: WorkedTodo[]) {
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const waiting = blockedByEach(todos);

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
  return new Map(todos.map(({ id }) => [id, urgency(id)]));
}

/** The priority that each to-do counts with in the order. */
export const countedAs = (todos: WorkedTodo[]) =>
  new Map([...urgenciesOf(todos)].map(([id, urgency]) => [id, urgency.slice(0, 2) as Priority]));

/** The order to do things in: the most urgent first, and whatever blocks a to-do before it. */
export function orderOf(todos: WorkedTodo[]): string[] {
  const urgencies = urgenciesOf(todos);
  const urgency = ({ id }: WorkedTodo) => urgencies.get(id) ?? "~";
  const left = todos.toSorted(
    (a, b) => urgency(a).localeCompare(urgency(b)) || a.id.localeCompare(b.id),
  );

  const order: string[] = [];
  while (left.length) {
    const isFree = (todo: WorkedTodo) =>
      [...openBlockersOf(todo)].every((id) => order.includes(id) || !urgencies.has(id));
    // Two to-dos can each need one step of the other. Then the more urgent one goes first.
    const next = left.findIndex(isFree);
    order.push(...left.splice(Math.max(next, 0), 1).map((todo) => todo.id));
  }
  return order;
}
