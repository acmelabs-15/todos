import { factsFor, isDate, isStepId, isTodoId, PRIORITIES } from "./list";
import type { Changed, Entry, Kind, Link, List, Priority, Step, Todo } from "./list";
import type { Problem } from "./list-problems";

type Parts = Record<string, unknown>;

const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown) => typeof value === "string";
const isListOf = (value: unknown, is: (each: unknown) => boolean) =>
  Array.isArray(value) && value.every(is);

/** Whether a value in a History entry can be shown, and written back by a revert. */
const IS_KIND: Record<Kind, (value: unknown) => boolean> = {
  text: isText,
  priority: (value) => value === "" || PRIORITIES.includes(value as Priority),
  date: (value) => value === "" || (typeof value === "string" && isDate(value)),
  texts: (value) => isListOf(value, isText),
  links: (value) =>
    isListOf(value, (link) => isParts(link) && isText(link.text) && isText(link.url)),
  flag: (value) => typeof value === "boolean",
  number: Number.isFinite,
};
const isAbout = (id: string) => id === "list" || isTodoId(id) || isStepId(id);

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
    /** Each fact under its ID, with its old and its new value. What can't be read is left out, so a revert never writes it. */
    changed() {
      const { changed = {} } = parts;
      const whole: Changed = {};
      for (const [about, facts] of isParts(changed) ? Object.entries(changed) : []) {
        if (!isAbout(about) || !isParts(facts)) {
          wrong(`a History entry is about ${about}, which is not an ID`);
          continue;
        }
        const kinds = factsFor(about);
        for (const [fact, pair] of Object.entries(facts)) {
          const kind = Object.hasOwn(kinds, fact) ? kinds[fact] : undefined;
          if (!kind) {
            wrong(`a History entry names ${fact}, which is not a fact of ${about}`);
          } else if (Array.isArray(pair) && pair.length === 2 && pair.every(IS_KIND[kind])) {
            whole[about] = { ...whole[about], [fact]: pair as [unknown, unknown] };
          } else {
            wrong(`a History entry needs the old and the new ${fact} of ${about}, as [old, new]`);
          }
        }
      }
      if (!isParts(changed)) {
        wrong("a History entry does not say what changed");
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
