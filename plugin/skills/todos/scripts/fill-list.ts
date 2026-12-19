import type { Changed, Entry, Link, List, Step, Todo } from "./list";
import type { Problem } from "./list-problems";

type Parts = Record<string, unknown>;

const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads the parts of one thing. A part that is left out is blank. One of the wrong kind is blank too, and a problem. */
function reader(parts: Parts, id: string, problems: Problem[]) {
  const wrong = (problem: string) => {
    problems.push({ id, problem });
  };
  const values = (name: string) => {
    const value = parts[name];
    if (value !== undefined && !Array.isArray(value)) {
      wrong(`${name} is not a list`);
    }
    return Array.isArray(value) ? (value as unknown[]) : [];
  };
  return {
    text(name: string) {
      const { [name]: value = "" } = parts;
      if (typeof value !== "string") {
        wrong(`${name} is not text`);
      }
      return typeof value === "string" ? value : "";
    },
    flag(name: string) {
      const { [name]: value = false } = parts;
      if (typeof value !== "boolean") {
        wrong(`${name} is not true or false`);
      }
      return value === true;
    },
    number(name: string, or: number) {
      const { [name]: value = or } = parts;
      if (typeof value !== "number") {
        wrong(`${name} is not a number`);
      }
      return typeof value === "number" ? value : or;
    },
    /** Each fact under its ID, with its old and its new value. */
    changed() {
      const { changed = {} } = parts;
      const whole: Changed = {};
      for (const [about, facts] of isParts(changed) ? Object.entries(changed) : []) {
        for (const [fact, pair] of isParts(facts) ? Object.entries(facts) : []) {
          if (Array.isArray(pair) && pair.length === 2) {
            whole[about] = { ...whole[about], [fact]: pair as [unknown, unknown] };
          }
        }
      }
      if (JSON.stringify(whole) !== JSON.stringify(changed)) {
        wrong("a History entry needs [old, new] for each fact that it changed");
      }
      return whole;
    },
    texts(name: string) {
      const all = values(name);
      if (all.some((value) => typeof value !== "string")) {
        wrong(`${name} has something that is not text`);
      }
      return all.filter((value) => typeof value === "string");
    },
    each<T>(name: string, kind: string, read: (parts: Parts, index: number) => T) {
      const all = values(name);
      if (!all.every(isParts)) {
        wrong(`${name} has something that is not ${kind}`);
      }
      return all.filter(isParts).map(read);
    },
  };
}

const nameOf = (parts: Parts, or: string) => (typeof parts.id === "string" && parts.id) || or;

/**
 * Turns what an agent wrote into a whole list, so that nothing after this has to
 * ask whether a part is there. The problems name each part of the wrong kind.
 */
export function fillList(value: unknown): { list: List; problems: Problem[] } {
  const problems: Problem[] = [];

  const step = (parts: Parts, index: number): Step => {
    const read = reader(parts, nameOf(parts, "a step"), problems);
    return {
      id: read.text("id"),
      text: read.text("text"),
      done: read.flag("done"),
      blockedBy: read.texts("blockedBy"),
      order: read.number("order", index + 1),
    };
  };
  const entry =
    (owner: string) =>
    (parts: Parts): Entry => {
      const read = reader(parts, owner, problems);
      return {
        at: read.text("at"),
        by: read.text("by"),
        changed: read.changed(),
        because: read.text("because"),
        reverts: read.text("reverts"),
      };
    };
  const todo = (parts: Parts): Todo => {
    const id = nameOf(parts, "a to-do");
    const link = (linkParts: Parts): Link => {
      const read = reader(linkParts, id, problems);
      return { text: read.text("text"), url: read.text("url") };
    };
    const read = reader(parts, id, problems);
    return {
      id: read.text("id"),
      title: read.text("title"),
      category: read.text("category"),
      priority: read.text("priority") as Todo["priority"],
      due: read.text("due"),
      tags: read.texts("tags"),
      blockedBy: read.texts("blockedBy"),
      links: read.each("links", "a link", link),
      details: read.text("details"),
      steps: read.each("steps", "a step", step),
      done: read.flag("done"),
      started: read.flag("started"),
      suggestion: read.text("suggestion"),
      review: read.texts("review"),
      history: read.each("history", "an entry", entry(id)),
    };
  };

  const read = reader(isParts(value) ? value : {}, "list", problems);
  const list: List = {
    title: read.text("title"),
    timeZone: read.text("timeZone"),
    categories: read.texts("categories"),
    tags: read.texts("tags"),
    todos: read.each("todos", "a to-do", todo),
    history: read.each("history", "an entry", entry("list")),
  };
  return { list, problems };
}
