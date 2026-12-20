import { fillList } from "./fill-list";
import { playBack } from "./history";
import { asTodo, isDate, isStepId, isTodoId, PRIORITIES } from "./list";
import type { Entry, List, Step, Todo } from "./list";
import { stepBlockers, todoOf } from "./todo-rules";

export type Problem = {
  id: string;
  problem: string;
};

const isWebAddress = (text: string) =>
  /^https?:\/\/[^\s<>"\\|]+$/u.test(text) && URL.canParse(text);

/** A time in UTC, as the database names its History entries: 2030-03-29T10:30:00Z, with or without milliseconds. */
export const isTime = (text: string) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/u.test(text) &&
  !Number.isNaN(Date.parse(text));

const hasLineBreak = (text: string) => /[\r\n]/u.test(text);

export const isTimeZone = (name: string) => {
  try {
    return Boolean(name && new Intl.DateTimeFormat("en", { timeZone: name }));
  } catch {
    return false;
  }
};

/** The list's own parts, outside its to-dos. */
function partProblems(list: List) {
  const problems: Problem[] = [];
  const add = (problem: string) => problems.push({ id: "list", problem });
  if (!list.title.trim()) {
    add("the title is blank");
  }
  if (hasLineBreak(list.title)) {
    add("the title has a line break");
  }
  if (!isTimeZone(list.timeZone)) {
    add(`time zone is ${list.timeZone || "blank"}; use a name such as America/New_York`);
  }
  for (const category of list.categories) {
    if (!category.trim()) {
      add("a category is blank");
    }
    if (hasLineBreak(category)) {
      add("a category has a line break");
    }
  }
  for (const tag of list.tags) {
    if (!/^#[\p{L}\p{N}_-]+$/u.test(tag)) {
      add(`tag ${tag} is not # and one word`);
    }
  }
  return problems;
}

function idProblems(todos: Todo[]) {
  const problems: Problem[] = [];
  const seen = new Set<string>();
  for (const todo of todos) {
    if (!isTodoId(todo.id)) {
      problems.push({ id: todo.id, problem: "a to-do's ID looks like T-001" });
    }
    if (seen.has(todo.id)) {
      problems.push({ id: todo.id, problem: "two to-dos use this ID" });
    }
    seen.add(todo.id);
    for (const step of todo.steps) {
      if (!isStepId(step.id) || todoOf(step.id) !== todo.id) {
        problems.push({ id: step.id, problem: `a step of ${todo.id} has an ID like ${todo.id}.1` });
      }
      if (seen.has(step.id)) {
        problems.push({ id: step.id, problem: "two steps use this ID" });
      }
      seen.add(step.id);
    }
  }
  return problems;
}

function stepProblems({ id, text }: Step) {
  const problems: Problem[] = [];
  if (!text.trim()) {
    problems.push({ id, problem: "the step is blank" });
  }
  if (hasLineBreak(text)) {
    problems.push({ id, problem: "the step has a line break" });
  }
  return problems;
}

function valueProblems(todo: Todo, { categories, tags }: List) {
  const problems: Problem[] = [];
  const add = (problem: string) => problems.push({ id: todo.id, problem });

  if (!todo.title.trim()) {
    add("the title is blank");
  }
  if (!categories.includes(todo.category)) {
    add(`category is ${todo.category || "blank"}; this list has ${categories.join(", ")}`);
  }
  if (!PRIORITIES.includes(todo.priority)) {
    add(`priority is ${todo.priority || "blank"}; use ${PRIORITIES.join(", ")}`);
  }
  if (todo.due && !isDate(todo.due)) {
    add(`due is ${todo.due}; use YYYY-MM-DD`);
  }
  for (const tag of todo.tags) {
    if (!tags.includes(tag)) {
      add(`tag ${tag} is not one of this list's tags`);
    }
  }
  for (const link of todo.links) {
    if (!isWebAddress(link.url)) {
      add(`link ${link.text} needs a web address`);
    }
    if (hasLineBreak(link.text)) {
      add("a link has a line break");
    }
  }
  if (hasLineBreak(todo.title)) {
    add("the title has a line break");
  }
  if (hasLineBreak(todo.suggestion)) {
    add("the suggestion has a line break");
  }
  if (todo.steps.length === 1) {
    add("one step alone is the to-do itself; add the others, or leave it out of a new list");
  }
  if (todo.done && todo.steps.length) {
    add("done is only for a to-do without steps; check its steps instead");
  }
  return [...problems, ...todo.steps.flatMap(stepProblems)];
}

/**
 * What has to be done before each to-do and step is done, by ID. A to-do needs its
 * own steps, and a step also needs its to-do's blockers.
 */
function needsById(todos: Todo[]) {
  const needs = new Map<string, string[]>();
  for (const todo of todos) {
    needs.set(todo.id, [...todo.blockedBy, ...todo.steps.map((step) => step.id)]);
    for (const step of todo.steps) {
      needs.set(step.id, stepBlockers(todo, step));
    }
  }
  return needs;
}

/** Some IDs, and all that can be reached from them along these links. */
function reach(links: Map<string, string[]>, ids: string[]) {
  const found = new Set(ids);
  for (const id of found) {
    for (const next of links.get(id) ?? []) {
      found.add(next);
    }
  }
  return found;
}

/** Everything that has to be done before this to-do is, by ID, with itself. */
export const allBlockersOf = (todos: Todo[], id: string): Set<string> =>
  reach(needsById(todos), [id]);

/** Everything that can't be done before one of these is, by ID, with these themselves. */
export function allBlockedBy(todos: Todo[], ids: string[]): Set<string> {
  const blocked = new Map<string, string[]>();
  for (const [id, needs] of needsById(todos)) {
    for (const need of needs) {
      blocked.set(need, [...(blocked.get(need) ?? []), id]);
    }
  }
  return reach(blocked, ids);
}

/** An ID, what blocks it, what blocks that in turn, and itself again. */
type Circle = [string, ...string[]];

/** Circles of blockers that share nothing with each other. Another one can come to light once these are fixed. */
function findCircles(needs: Map<string, string[]>) {
  const circles: Circle[] = [];
  const visited = new Set<string>();
  const path: string[] = [];
  const visit = (id: string) => {
    const start = path.indexOf(id);
    if (start !== -1) {
      const circle: Circle = [id, ...path.slice(start + 1), id];
      if (!circles.flat().some((other) => circle.includes(other))) {
        circles.push(circle);
      }
      return;
    }
    if (visited.has(id)) {
      return;
    }
    path.push(id);
    for (const next of needs.get(id) ?? []) {
      visit(next);
    }
    path.pop();
    visited.add(id);
  };
  for (const id of needs.keys()) {
    visit(id);
  }
  return circles;
}

const circleProblems = (needs: Map<string, string[]>) =>
  findCircles(needs).map((circle) => ({
    id: circle[0],
    problem: `blockers go in a circle: ${circle.join(" → ")}`,
  }));

/** What is wrong between to-dos. Each can look right by itself. */
export function blockerProblems(todos: Todo[]) {
  const needs = needsById(todos);
  const unknown = todos
    .flatMap((todo) => [todo, ...todo.steps])
    .flatMap(({ id, blockedBy }) =>
      blockedBy
        .filter((blocker) => !needs.has(blocker))
        .map((blocker) => ({ id, problem: `blocked by ${blocker}, which is not in the list` })),
    );
  return [...unknown, ...circleProblems(needs)];
}

/** A chat can guess the time wrong by some hours. One that is more than a day ahead would stand before all that really comes after it. */
export const isAhead = (at: string, now: number) => Date.parse(at) > now + 86_400_000;

function entryProblems(entries: Entry[], known: string[], todoIds: Set<string>, now: number) {
  const problems: string[] = [];
  const times = new Set(entries.map(({ at }) => at));
  if (times.size < entries.length) {
    problems.push("two entries have the same time");
  }
  for (const { at, by, changed, because, reverts } of entries) {
    const add = (problem: string) => problems.push(`the entry at ${at || "no time"} ${problem}`);
    if (!isTime(at)) {
      add("needs a time in UTC, such as 2030-03-29T10:30:00Z");
    }
    if (isAhead(at, now)) {
      add("has a time that is still to come");
    }
    if (!by.trim()) {
      add("does not say who did it in by");
    }
    if (!Object.keys(changed).length) {
      add("does not say what changed");
    }
    for (const id of Object.keys(changed).filter((each) => !known.includes(each))) {
      add(`is about ${id}, which is not here; nothing is ever deleted`);
    }
    if (because && because !== "list" && !todoIds.has(because)) {
      add(`is because of ${because}, which is not in the list`);
    }
    if (reverts && !times.has(reverts)) {
      add(`reverts one at ${reverts}, which is not here`);
    }
  }
  return problems;
}

/** Values that no entry explains. Somebody changed them without one, or wrote a wrong old value. */
const gapProblems = (todo: Todo) =>
  playBack(todo).flatMap(({ entry, unexplained }) =>
    unexplained
      .filter(({ found }) => found !== undefined)
      .map(
        ({ id, fact, said, found }) =>
          `the entry at ${entry.at} gave ${fact} of ${id} the value ${JSON.stringify(said)}, and later it was ${JSON.stringify(found)} with no entry for that`,
      ),
  );

function historyProblems({ todos, ...about }: List, now: number, others: string[] = []): Problem[] {
  const todoIds = new Set([...todos.map(({ id }) => id), ...others]);
  return [asTodo(about), ...todos].flatMap((each) => {
    const known = [each.id, ...each.steps.map((step) => step.id)];
    const problems = [...entryProblems(each.history, known, todoIds, now), ...gapProblems(each)];
    return problems.map((problem) => ({ id: each.id, problem }));
  });
}

/**
 * Reads a list that an agent wrote or a page held, and finds everything in it that
 * breaks the format. Build only from the `list` it returns: every part is there.
 */
export function checkList(value: unknown, now = Date.now()): { list: List; problems: Problem[] } {
  const { list, problems } = fillList(value);
  if (!Array.isArray((value as Partial<List> | null)?.todos)) {
    return { list, problems: [{ id: "list", problem: "todos is missing" }] };
  }
  return {
    list,
    problems: [
      ...problems,
      ...partProblems(list),
      ...idProblems(list.todos),
      ...list.todos.flatMap((todo) => valueProblems(todo, list)),
      ...blockerProblems(list.todos),
      ...historyProblems(list, now),
    ],
  };
}

/**
 * What is wrong with each to-do, or with the list, by itself. What it names in another
 * one counts as right: a category, a tag, a blocker, or the to-do where an action started.
 */
export function checkEachAlone(value: unknown, now = Date.now()): Problem[] {
  const { list, problems } = fillList(value);
  const named = [list, ...list.todos].flatMap(({ history }) =>
    history.map(({ because }) => because ?? ""),
  );
  return [
    ...problems,
    ...partProblems(list),
    ...idProblems(list.todos),
    ...list.todos.flatMap((todo) =>
      valueProblems(todo, {
        ...list,
        categories: [todo.category].filter(Boolean),
        tags: todo.tags,
      }),
    ),
    ...list.todos.flatMap((todo) => circleProblems(needsById([todo]))),
    ...historyProblems(list, now, named),
  ];
}
