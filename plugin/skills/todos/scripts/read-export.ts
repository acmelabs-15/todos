/** Makes a list again from the JSON file that a page or the script exported (DEC-056). */
import { isParts } from "./documents";
import type { Parts } from "./documents";

const partsIn = (value: unknown) => (Array.isArray(value) ? value.filter(isParts) : []);

export const isExport = (value: unknown): value is Parts =>
  isParts(value) && value.type === "Epic" && Array.isArray(value.tasks);

/** A status that follows from the facts is left out. Only Done is a fact, of a step and of a to-do without steps. */
const stepOf = ({ key: id, title: text, status, blockedBy, order }: Parts): Parts => ({
  id,
  text,
  done: status === "Done",
  blockedBy,
  order,
});

function todoOf({ key: id, status, subtasks, id: _number, type: _type, ...facts }: Parts): Parts {
  const steps = partsIn(subtasks).map(stepOf);
  return { ...facts, id, steps, done: !steps.length && status === "Done" };
}

export function listFromExport(epic: Parts): Parts {
  const { title, timeZone, categories, tags, history, tasks } = epic;
  return { title, timeZone, categories, tags, history, todos: partsIn(tasks).map(todoOf) };
}
