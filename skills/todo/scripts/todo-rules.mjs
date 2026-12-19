/**
 * The rules that turn a list's stored cells into its state.
 *
 * One copy serves both sides: todo-list.mjs imports this file, and the page
 * carries it inline. It uses nothing but the language itself.
 */

/** Removes the note that names a next step's blockers. */
const withoutBlockers = (text) => text.replace(/\s*\(blocked by [^)]*\)\s*$/, "");

const withBlockers = (text, blockers) =>
  blockers.length ? `${text} (blocked by ${blockers.join(", ")})` : text;

/** The status a to-do's steps give it. Waiting is set by hand, so it stays until all steps are done. */
function rollUp(todo) {
  if (!todo.steps.length) return todo.status;
  const done = todo.steps.filter((step) => step.done).length;
  if (done === todo.steps.length) return "Done";
  if (todo.status === "Waiting") return "Waiting";
  return done ? "In progress" : "To do";
}

function findNextStep(todo) {
  if (todo.status === "Done") return "";
  if (!todo.steps.length) {
    const text = withoutBlockers(todo.nextStep);
    return text && withBlockers(text, todo.openBlockers);
  }
  const open = todo.steps.filter((step) => !step.done);
  const next = open.find((step) => !step.openBlockers.length) ?? open[0];
  return withBlockers(`${next.id} ${next.text}`, next.openBlockers);
}

/** Puts ticks on a copy of the to-dos. A to-do without steps is ticked by its own ID. */
function applyTicks(todos, ticks) {
  const done = new Map(ticks.map((tick) => [tick.id, tick.done]));
  return todos.map((todo) => {
    const steps = todo.steps.map((step) => ({ ...step, done: done.get(step.id) ?? step.done }));
    if (steps.length || !done.has(todo.id)) return { ...todo, steps };
    if (done.get(todo.id)) return { ...todo, steps, status: "Done" };
    return { ...todo, steps, status: todo.status === "Done" ? "To do" : todo.status };
  });
}

/**
 * Works out each to-do's status, next step and open blockers, with the ticks
 * that wait to be synced already applied. Returns new to-dos, in the same order.
 *
 * @param {object[]} todos the list's to-dos
 * @param {{id: string, done: boolean}[]} ticks
 */
export function workOut(todos, ticks = []) {
  const ticked = applyTicks(todos, ticks).map((todo) => ({ ...todo, status: rollUp(todo) }));
  const finished = new Set();
  for (const todo of ticked) {
    if (todo.status === "Done") finished.add(todo.id);
    for (const step of todo.steps) if (step.done) finished.add(step.id);
  }
  const stillOpen = (ids) => [...new Set(ids)].filter((id) => !finished.has(id));
  return ticked.map((todo) => {
    const steps = todo.steps.map((step) => ({
      ...step,
      openBlockers: step.done ? [] : stillOpen([...todo.blockedBy, ...step.blockedBy]),
    }));
    const openBlockers = todo.status === "Done" ? [] : stillOpen(todo.blockedBy);
    const worked = { ...todo, steps, openBlockers };
    return { ...worked, nextStep: findNextStep(worked) };
  });
}
