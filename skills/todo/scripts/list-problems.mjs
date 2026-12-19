import { workOut } from "./todo-rules.mjs";

const PRIORITIES = ["P0", "P1", "P2", "P3"];
const STATUSES = ["To do", "In progress", "Waiting", "Done"];
const TODO_ID = /^T-\d{3,}$/;
const ID_IN_TEXT = /T-\d{3,}(?:\.\d+)?/g;

const isDate = (text) => {
  const date = new Date(`${text}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(text);
};

const isWebAddress = (text) => /^https?:\/\/\S+$/.test(text);

/** Fills the parts a to-do may leave out, so that every check can read them. */
const withAllParts = (todo) => ({
  category: "", priority: "", status: "", due: "", nextStep: "", notes: "", task: "",
  ...todo,
  id: String(todo.id ?? ""),
  tags: todo.tags ?? [],
  links: todo.links ?? [],
  blockedBy: todo.blockedBy ?? [],
  steps: (todo.steps ?? []).map((step) => ({ done: false, text: "", ...step, blockedBy: step.blockedBy ?? [] })),
});

function idProblems(todos) {
  const problems = [];
  const seen = new Set();
  for (const todo of todos) {
    if (!TODO_ID.test(todo.id)) problems.push({ id: todo.id, problem: "a to-do's ID looks like T-001" });
    if (seen.has(todo.id)) problems.push({ id: todo.id, problem: "two to-dos use this ID" });
    seen.add(todo.id);
    for (const step of todo.steps) {
      const number = step.id?.startsWith(`${todo.id}.`) ? step.id.slice(todo.id.length + 1) : "";
      if (!/^[1-9]\d*$/.test(number)) {
        problems.push({ id: step.id, problem: `a step of ${todo.id} has an ID like ${todo.id}.1` });
      }
      if (seen.has(step.id)) problems.push({ id: step.id, problem: "two steps use this ID" });
      seen.add(step.id);
    }
  }
  return problems;
}

function valueProblems(todo, list) {
  const problems = [];
  const add = (problem) => problems.push({ id: todo.id, problem });
  const mustBeOneOf = (name, allowed, say) => {
    if (!allowed.includes(todo[name])) add(`${name} is ${todo[name] || "blank"}; ${say} ${allowed.join(", ")}`);
  };
  mustBeOneOf("category", list.categories, "this list has");
  mustBeOneOf("priority", PRIORITIES, "use");
  mustBeOneOf("status", STATUSES, "use");
  if (todo.due && !isDate(todo.due)) add(`due is ${todo.due}; use YYYY-MM-DD or leave it blank`);
  for (const tag of todo.tags) if (!list.tags.includes(tag)) add(`tag ${tag} is not one of this list's tags`);
  for (const link of todo.links) if (!isWebAddress(link.url)) add(`link ${link.text} needs a web address`);
  if (!todo.task.trim()) add("task is blank");
  for (const name of ["task", "nextStep", "notes"]) {
    if (/[\r\n]/.test(todo[name])) add(`${name === "nextStep" ? "next step" : name} has a line break`);
  }
  for (const step of todo.steps) {
    if (!step.text.trim()) problems.push({ id: step.id, problem: "step is blank" });
    if (/[\r\n]/.test(step.text)) problems.push({ id: step.id, problem: "step has a line break" });
  }
  return problems;
}

/**
 * What has to be done before each to-do and step is done. A to-do waits for its
 * own steps, and a step also waits for its to-do's blockers.
 */
function waitsFor(todos) {
  const needs = new Map();
  for (const todo of todos) {
    needs.set(todo.id, [...todo.blockedBy, ...todo.steps.map((step) => step.id)]);
    for (const step of todo.steps) needs.set(step.id, [...todo.blockedBy, ...step.blockedBy]);
  }
  return needs;
}

/** Every circle of blockers, each one once. */
function findCircles(needs) {
  const circles = [];
  const finished = new Set();
  const path = [];
  const visit = (id) => {
    const start = path.indexOf(id);
    if (start >= 0) return circles.push([...path.slice(start), id]);
    if (finished.has(id)) return;
    path.push(id);
    for (const next of needs.get(id) ?? []) visit(next);
    path.pop();
    finished.add(id);
  };
  for (const id of needs.keys()) visit(id);
  return circles;
}

function blockerProblems(todos, worked) {
  const problems = [];
  const needs = waitsFor(todos);
  const finished = new Set(
    worked.flatMap((todo) => [
      ...(todo.status === "Done" ? [todo.id] : []),
      ...todo.steps.filter((step) => step.done).map((step) => step.id),
    ]),
  );
  for (const { id, blockedBy } of todos.flatMap((todo) => [todo, ...todo.steps])) {
    for (const blocker of blockedBy) {
      if (!needs.has(blocker)) problems.push({ id, problem: `blocked by ${blocker}, which is not in the list` });
      else if (finished.has(blocker)) problems.push({ id, problem: `${blocker} is done; clear it from blocked by` });
    }
  }
  for (const circle of findCircles(needs)) {
    problems.push({ id: circle[0], problem: `blockers go in a circle: ${circle.join(" → ")}` });
  }
  return problems;
}

/** Cells that other cells decide: the status, and the next step. */
function followingProblems(todos, worked) {
  return todos.flatMap((todo, index) => {
    const { status, nextStep } = worked[index];
    const problems = [];
    if (todo.status !== status) problems.push({ id: todo.id, problem: `status is ${todo.status}; its steps make it ${status}` });
    if (!nextStep && status !== "Done") problems.push({ id: todo.id, problem: "next step is blank, and the to-do is not done" });
    else if (todo.nextStep !== nextStep) {
      problems.push({ id: todo.id, problem: nextStep ? `next step should be "${nextStep}"` : "next step should be blank, because the to-do is done" });
    }
    return problems;
  });
}

function historyProblems(todos, history) {
  const problems = [];
  const known = new Set(todos.flatMap((todo) => [todo.id, ...todo.steps.map((step) => step.id)]));
  const named = new Set(history.flatMap((row) => row.id?.match(ID_IN_TEXT) ?? []));
  for (const id of named) {
    if (!known.has(id)) problems.push({ id, problem: "History has this ID, and the list does not; to-dos are never deleted" });
  }
  for (const todo of todos) if (!named.has(todo.id)) problems.push({ id: todo.id, problem: "no History row" });
  if (history.some((row) => !isDate(row.date))) problems.push({ id: "History", problem: "a row's date is not YYYY-MM-DD" });
  if (history.some((row, index) => index && row.date > history[index - 1].date)) {
    problems.push({ id: "History", problem: "rows are not newest first" });
  }
  return problems;
}

/**
 * Finds everything in a list that breaks the doc's format rules.
 *
 * @returns {{id: string, problem: string}[]} empty when the list is right
 */
export function findProblems(list) {
  if (!Array.isArray(list.todos)) return [{ id: "list", problem: "todos is missing" }];
  const todos = list.todos.map(withAllParts);
  const values = { categories: list.categories ?? [], tags: list.tags ?? [] };
  const worked = workOut(todos);
  return [
    ...idProblems(todos),
    ...todos.flatMap((todo) => valueProblems(todo, values)),
    ...blockerProblems(todos, worked),
    ...followingProblems(todos, worked),
    ...historyProblems(todos, list.history ?? []),
  ];
}
