import { type HistoryRow, type List, PRIORITIES, type Step, type Todo } from "./list";

export interface Problem {
  id: string;
  problem: string;
}

const isDate = (text: string) => {
  const date = new Date(`${text}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(text);
};

const isWebAddress = (text: string) => /^https?:\/\/\S+$/.test(text);

const isTimeZone = (name: string) => {
  try {
    return Boolean(name && new Intl.DateTimeFormat("en", { timeZone: name }));
  } catch {
    return false;
  }
};

/** Fills the parts a to-do may leave out, so that every check can read them. */
function withAllParts(todo: Partial<Todo>): Todo {
  const blank = { title: "", category: "", priority: "", due: "", waitingOn: "", notes: "" };
  const steps = (todo.steps ?? []).map((step: Partial<Step>) => ({
    ...step,
    id: String(step.id ?? ""),
    text: step.text ?? "",
    done: step.done ?? false,
    blockedBy: step.blockedBy ?? [],
  }));
  const { tags = [], links = [], blockedBy = [] } = todo;
  return { ...blank, ...todo, id: String(todo.id ?? ""), tags, links, blockedBy, steps } as Todo;
}

function idProblems(todos: Todo[]) {
  const problems: Problem[] = [];
  const seen = new Set<string>();
  for (const todo of todos) {
    if (!/^T-\d{3,}$/.test(todo.id)) problems.push({ id: todo.id, problem: "a to-do's ID looks like T-001" });
    if (seen.has(todo.id)) problems.push({ id: todo.id, problem: "two to-dos use this ID" });
    seen.add(todo.id);
    for (const step of todo.steps) {
      const number = step.id.startsWith(`${todo.id}.`) ? step.id.slice(todo.id.length + 1) : "";
      if (!/^[1-9]\d*$/.test(number)) {
        problems.push({ id: step.id, problem: `a step of ${todo.id} has an ID like ${todo.id}.1` });
      }
      if (seen.has(step.id)) problems.push({ id: step.id, problem: "two steps use this ID" });
      seen.add(step.id);
    }
  }
  return problems;
}

function valueProblems(todo: Todo, { categories = [], tags = [] }: Partial<List>) {
  const problems: Problem[] = [];
  const add = (problem: string, id = todo.id) => problems.push({ id, problem });
  const hasLineBreak = (text: string) => /[\r\n]/.test(text);

  if (!todo.title.trim()) add("the title is blank");
  if (!categories.includes(todo.category)) {
    add(`category is ${todo.category || "blank"}; this list has ${categories.join(", ")}`);
  }
  if (!PRIORITIES.includes(todo.priority)) add(`priority is ${todo.priority || "blank"}; use ${PRIORITIES.join(", ")}`);
  if (todo.due && !isDate(todo.due)) add(`due is ${todo.due}; use YYYY-MM-DD`);
  for (const tag of todo.tags) if (!tags.includes(tag)) add(`tag ${tag} is not one of this list's tags`);
  for (const link of todo.links) if (!isWebAddress(link.url)) add(`link ${link.text} needs a web address`);
  if (hasLineBreak(todo.title)) add("the title has a line break");
  if (hasLineBreak(todo.waitingOn)) add("waiting on has a line break");
  if (hasLineBreak(todo.notes)) add("notes has a line break");
  if (!todo.steps.length) add("has no step; every to-do has at least one");
  for (const step of todo.steps) {
    if (!step.text.trim()) add("the step is blank", step.id);
    if (hasLineBreak(step.text)) add("the step has a line break", step.id);
  }
  return problems;
}

/**
 * What has to be done before each to-do and step is done. A to-do waits for its
 * own steps, and a step also waits for its to-do's blockers.
 */
function waitsFor(todos: Todo[]) {
  const needs = new Map<string, string[]>();
  for (const todo of todos) {
    needs.set(todo.id, [...todo.blockedBy, ...todo.steps.map((step) => step.id)]);
    for (const step of todo.steps) needs.set(step.id, [...todo.blockedBy, ...step.blockedBy]);
  }
  return needs;
}

/** Every circle of blockers, each one once. */
function findCircles(needs: Map<string, string[]>) {
  const circles: string[][] = [];
  const visited = new Set<string>();
  const path: string[] = [];
  const visit = (id: string) => {
    const start = path.indexOf(id);
    if (start >= 0) circles.push([...path.slice(start), id]);
    if (start >= 0 || visited.has(id)) return;
    path.push(id);
    for (const next of needs.get(id) ?? []) visit(next);
    path.pop();
    visited.add(id);
  };
  for (const id of needs.keys()) visit(id);
  return circles;
}

function blockerProblems(todos: Todo[]) {
  const needs = waitsFor(todos);
  const unknown = todos
    .flatMap((todo) => [todo, ...todo.steps])
    .flatMap(({ id, blockedBy }) =>
      blockedBy
        .filter((blocker) => !needs.has(blocker))
        .map((blocker) => ({ id, problem: `blocked by ${blocker}, which is not in the list` })),
    );
  const circles = findCircles(needs).map((circle) => ({
    id: circle[0]!,
    problem: `blockers go in a circle: ${circle.join(" → ")}`,
  }));
  return [...unknown, ...circles];
}

function historyProblems(todos: Todo[], history: HistoryRow[]) {
  const problems: Problem[] = [];
  const known = new Set(todos.flatMap((todo) => [todo.id, ...todo.steps.map((step) => step.id)]));
  const named = new Set(history.flatMap((row) => String(row.id).match(/T-\d{3,}(?:\.\d+)?/g) ?? []));
  for (const id of named) {
    if (!known.has(id)) problems.push({ id, problem: "History has this ID, and the list does not; nothing is ever deleted" });
  }
  for (const todo of todos) if (!named.has(todo.id)) problems.push({ id: todo.id, problem: "no History row" });
  if (history.some((row) => !isDate(row.date))) problems.push({ id: "History", problem: "a row's date is not YYYY-MM-DD" });
  // Only the top is checked: older rows can't be moved, because History is never edited.
  if (history.some((row) => row.date > history[0]!.date)) {
    problems.push({ id: "History", problem: "the newest row is not at the top" });
  }
  return problems;
}

/**
 * Finds everything in a list that breaks the doc's format. The list comes from
 * an agent, so any part of it can be missing. No problems means it is right.
 */
export function findProblems(list: Partial<List>): Problem[] {
  if (!Array.isArray(list.todos)) return [{ id: "list", problem: "todos is missing" }];
  const todos = list.todos.map(withAllParts);
  return [
    ...(isTimeZone(list.timeZone ?? "")
      ? []
      : [{ id: "list", problem: `time zone is ${list.timeZone || "blank"}; use a name such as America/New_York` }]),
    ...idProblems(todos),
    ...todos.flatMap((todo) => valueProblems(todo, list)),
    ...blockerProblems(todos),
    ...historyProblems(todos, list.history ?? []),
  ];
}
