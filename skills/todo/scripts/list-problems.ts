import { plain, STEP_BLOCKERS } from "./doc-format";
import { fillList } from "./fill-list";
import { type HistoryRow, type List, PRIORITIES, type Todo } from "./list";
import { stepBlockers } from "./todo-rules";

export interface Problem {
  id: string;
  problem: string;
}

export const isDate = (text: string) => {
  const date = new Date(`${text}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(text);
};

const isWebAddress = (text: string) => /^https?:\/\/[^\s<>"\\|]+$/.test(text) && URL.canParse(text);

/** The sync prompt holds these addresses, so nothing may stand in them but an artifact's ID. */
const isArtifactAddress = (text: string) => /^https:\/\/claude\.ai\/(code\/)?artifact\/[\w-]+$/.test(text);

const hasLineBreak = (text: string) => /[\r\n]/.test(text);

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
  if (!list.title.trim()) add("the title is blank");
  if (hasLineBreak(list.title)) add("the title has a line break");
  if (!isTimeZone(list.timeZone)) add(`time zone is ${list.timeZone || "blank"}; use a name such as America/New_York`);
  for (const part of ["docUrl", "pageUrl"] as const) {
    if (list[part] && !isArtifactAddress(list[part])) add(`${part} is not the address of a claude.ai artifact`);
  }
  if (list.syncTaskId && !/^trig_\w+$/.test(list.syncTaskId)) add("syncTaskId looks like trig_ and letters");
  for (const category of list.categories) {
    if (!category.trim()) add("a category is blank");
    if (/[,\r\n]/.test(category)) add(`category ${category} has a comma or a line break`);
  }
  for (const tag of list.tags) if (!/^#[\p{L}\p{N}_-]+$/u.test(tag)) add(`tag ${tag} is not # and one word`);
  return problems;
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

function valueProblems(todo: Todo, { categories, tags }: List) {
  const problems: Problem[] = [];
  const add = (problem: string, id = todo.id) => problems.push({ id, problem });

  if (!todo.title.trim()) add("the title is blank");
  if (!categories.includes(todo.category)) {
    add(`category is ${todo.category || "blank"}; this list has ${categories.join(", ")}`);
  }
  if (!PRIORITIES.includes(todo.priority)) add(`priority is ${todo.priority || "blank"}; use ${PRIORITIES.join(", ")}`);
  if (todo.due && !isDate(todo.due)) add(`due is ${todo.due}; use YYYY-MM-DD`);
  for (const tag of todo.tags) if (!tags.includes(tag)) add(`tag ${tag} is not one of this list's tags`);
  for (const link of todo.links) {
    if (!isWebAddress(link.url)) add(`link ${link.text} needs a web address`);
    if (hasLineBreak(link.text)) add("a link has a line break");
  }
  if (hasLineBreak(todo.title)) add("the title has a line break");
  if (hasLineBreak(todo.suggestion)) add("the suggestion has a line break");
  for (const { text, url } of todo.externalBlockers) {
    if (!text.trim()) add("an external blocker has no name");
    if (hasLineBreak(text)) add("an external blocker has a line break");
    if (url && !isWebAddress(url)) add(`external blocker ${text} needs a web address, or none`);
  }
  if (todo.done && todo.steps.length) add("done is only for a to-do without steps; check its steps instead");
  for (const step of todo.steps) {
    if (!step.text.trim()) add("the step is blank", step.id);
    if (hasLineBreak(step.text)) add("the step has a line break", step.id);
    if (STEP_BLOCKERS.test(plain(step.text))) add("the step ends in (blocked by …); put its blockers in blockedBy", step.id);
  }
  return problems;
}

/**
 * What has to be done before each to-do and step is done, by ID. A to-do needs its
 * own steps, and a step also needs its to-do's blockers.
 */
function needsById(todos: Todo[]) {
  const needs = new Map<string, string[]>();
  for (const todo of todos) {
    needs.set(todo.id, [...todo.blockedBy, ...todo.steps.map((step) => step.id)]);
    for (const step of todo.steps) needs.set(step.id, stepBlockers(todo, step));
  }
  return needs;
}

/** Circles of blockers that share nothing with each other. Another one can come to light once these are fixed. */
function findCircles(needs: Map<string, string[]>) {
  const circles: string[][] = [];
  const visited = new Set<string>();
  const path: string[] = [];
  const visit = (id: string) => {
    const start = path.indexOf(id);
    if (start >= 0) {
      const circle = [...path.slice(start), id];
      if (!circles.flat().some((other) => circle.includes(other))) circles.push(circle);
      return;
    }
    if (visited.has(id)) return;
    path.push(id);
    for (const next of needs.get(id) ?? []) visit(next);
    path.pop();
    visited.add(id);
  };
  for (const id of needs.keys()) visit(id);
  return circles;
}

function blockerProblems(todos: Todo[]) {
  const needs = needsById(todos);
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
  const named = new Set(history.flatMap((row) => row.id.match(/T-\d{3,}(?:\.\d+)?/g) ?? []));
  for (const { id } of history) {
    if (!/^T-\d{3,}(\.\d+)?(, ?T-\d{3,}(\.\d+)?)*$/.test(id)) {
      problems.push({ id: "History", problem: `${id || "a blank"} is not an ID, or IDs with commas` });
    }
  }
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
 * Reads a list that an agent wrote or a doc held, and finds everything in it that
 * breaks the format. Build only from the `list` it returns: every part is there.
 */
export function checkList(value: unknown): { list: List; problems: Problem[] } {
  const { list, problems } = fillList(value);
  if (!Array.isArray((value as Partial<List> | null)?.todos)) return { list, problems: [{ id: "list", problem: "todos is missing" }] };
  return {
    list,
    problems: [
      ...problems,
      ...partProblems(list),
      ...idProblems(list.todos),
      ...list.todos.flatMap((todo) => valueProblems(todo, list)),
      ...blockerProblems(list.todos),
      ...historyProblems(list.todos, list.history),
    ],
  };
}
