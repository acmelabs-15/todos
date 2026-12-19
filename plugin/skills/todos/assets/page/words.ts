/** Says what a History entry did, as lines with an icon. The entry itself holds only the old and the new values. */
import { isAdded } from "../../scripts/history";
import type { Moment } from "../../scripts/history";
import type { FactName, Link, Todo } from "../../scripts/list";
import { ownStatus, same, todoOf } from "../../scripts/todo-rules";
import { dateText } from "./arrange";
import { PRIORITY_MARKS, tagName } from "./marks";

/** Words, or a value that looks in the page as it does on a card. Each has its text, for a search and for a screen reader. */
export type Piece =
  | string
  | { is: "status" | "priority" | "due" | "category" | "tag"; text: string }
  | { is: "link"; text: string; url: string }
  /** A to-do, which it leads to. */
  | { is: "todo"; text: string; id: string }
  /** Leads to another entry of the same to-do. */
  | { is: "entry"; text: string; at: string }
  /** Longer words, which start a line of their own. */
  | { is: "block"; text: string };

/** Each type of change has an icon of its own, the same everywhere. */
export const ICONS = {
  status: "acme-change-circle-icon",
  completed: "acme-check-circle-icon",
  reopened: "acme-radio-button-unchecked-icon",
  added: "acme-add-circle-icon",
  words: "acme-edit-icon",
  order: "acme-swap-vert-icon",
  priority: "acme-flag-icon",
  due: "acme-event-icon",
  category: "acme-folder-icon",
  tag: "acme-sell-icon",
  link: "acme-link-icon",
  details: "acme-notes-icon",
  suggestion: "acme-lightbulb-icon",
  timeZone: "acme-schedule-icon",
  blocked: "acme-lock-icon",
  unblocked: "acme-lock-open-icon",
  because: "acme-subdirectory-arrow-right-icon",
  reverted: "acme-undo-icon",
  stays: "acme-remove-icon",
  gap: "acme-warning-icon",
} as const;

/** One thing that an action did. */
export type Line = { icon: keyof typeof ICONS; pieces: Piece[] };

export const textOf = ({ pieces }: Line) =>
  pieces.map((piece) => (typeof piece === "string" ? piece : piece.text)).join("");

export type Naming = {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  today: string;
  /** Says what is still to come, for the question before it: "Reopen" and not "Reopened". */
  isAhead?: boolean;
};

const VERBS = {
  complete: ["Completed", "Complete"],
  reopen: ["Reopened", "Reopen"],
  add: ["Added", "Add"],
  remove: ["Removed", "Remove"],
  move: ["Moved", "Move"],
  change: ["Changed", "Change"],
  start: ["Started", "Start"],
  stop: ["No longer started", "Mark as not started"],
} as const;
const verb = (name: keyof typeof VERBS, { isAhead }: Naming) => VERBS[name][isAhead ? 1 : 0];

/** Such as "step 2: Pick a park", or "steps 2 and 3" for several. */
function stepsIn(todo: Todo, ids: string[]) {
  const found = todo.steps.flatMap((step, index) =>
    ids.includes(step.id) ? [{ number: String(index + 1), text: step.text }] : [],
  );
  const [first] = found;
  if (found.length === 1 && first) {
    return `step ${first.number}: ${first.text}`;
  }
  return `steps ${new Intl.ListFormat("en-US").format(found.map(({ number }) => number))}`;
}

const numberOf = (todo: Todo, id: string) => todo.steps.findIndex((step) => step.id === id) + 1;

const NAMES: Record<FactName, string> = {
  title: "The title",
  category: "The category",
  priority: "The priority",
  due: "The due date",
  tags: "The tags",
  blockedBy: "What blocks it",
  links: "The links",
  details: "The details",
  suggestion: "The suggestion",
  started: "The status",
  done: "The status",
  timeZone: "The time zone",
  categories: "The categories",
  text: "The step",
  order: "The order",
};
/** What to call a fact in a sentence about it. */
export const factName = (todo: Todo, id: string, fact: string) =>
  id === todo.id ? NAMES[fact as FactName] : `Step ${numberOf(todo, id)}`;

/** Long words are cut, because an entry is read in passing. */
const LONGEST = 200;
const short = (text: string) => (text.length > LONGEST ? `${text.slice(0, LONGEST)}…` : text);

const texts = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
const without = <T>(values: T[], others: T[]) =>
  values.filter((value) => !others.some((other) => same(value, other)));

/** What the words for a fact need to know. `about` is the to-do, the step or the list that it belongs to. */
type Telling = Naming & { moment: Moment; about: string; from: unknown; to: unknown };

/** The old and the new value, such as "Category: Garden → House". One that is blank is "none". */
function both(
  icon: Line["icon"],
  name: string,
  { from, to }: Telling,
  show: (value: string) => Piece,
): Line[] {
  const one = (value: unknown) => (value ? show(String(value)) : "none");
  return [{ icon, pieces: [`${name}: `, one(from), " → ", one(to)] }];
}
export const quote = (value: string) => `“${short(value)}”`;

/** A few names in a sentence. A list that others can change can have any number of them, and of any length. */
const MOST_NAMES = 3;

/** What blocks something, in words. Without another to-do, it is a step of its own. */
export function blockersSay(ids: Iterable<string>, names: Naming["names"]) {
  const all = [...new Set([...ids].map((id) => names.get(id) ?? id))];
  const more = all.length - MOST_NAMES;
  const parts = [...all.slice(0, MOST_NAMES).map(quote), ...(more > 0 ? [`${more} more`] : [])];
  return new Intl.ListFormat("en-US").format(parts) || "one of its own steps";
}

/** Puts the same thing between some pieces. */
const between = (pieces: Piece[], what: string) =>
  pieces.flatMap((piece, index) => (index ? [what, piece] : [piece]));

/** What came into a list of values and what went out of it, or the whole of both when only the order changed. */
function difference<T>(
  icon: Line["icon"],
  [name, names]: [string, string],
  telling: Telling,
  show: (value: T) => Piece,
): Line[] {
  const [from, to] = [telling.from as T[], telling.to as T[]];
  const all = (values: T[]) => between(values.map(show), name === "link" ? ", " : " ");
  const line = (action: "add" | "remove", values: T[]): Line[] =>
    values.length
      ? [
          {
            icon,
            pieces: [
              `${verb(action, telling)} the ${values.length > 1 ? names : name} `,
              ...all(values),
            ],
          },
        ]
      : [];
  const lines = [...line("add", without(to, from)), ...line("remove", without(from, to))];
  if (lines.length) {
    return lines;
  }
  return [
    {
      icon,
      pieces: [`${verb("move", telling)} the ${names}: `, ...all(from), " → ", ...all(to)],
    },
  ];
}

function blockerLines({ moment, about, from, to, names }: Telling): Line[] {
  const { before, after } = moment;
  const line = (icon: Line["icon"], words: string) => (id: string) => {
    const start = about === before.id ? "" : `Step ${numberOf(after, about)} is `;
    const name = names.get(id) ?? id;
    // A step of its own needs no link.
    const blocker: Piece =
      todoOf(id) === before.id ? name : { is: "todo", text: name, id: todoOf(id) };
    return {
      icon,
      pieces: [start + (start ? words : words.charAt(0).toUpperCase() + words.slice(1)), blocker],
    };
  };
  return [
    ...without(texts(to), texts(from)).map(line("blocked", "blocked by ")),
    ...without(texts(from), texts(to)).map(line("unblocked", "no longer blocked by ")),
  ];
}

const TELL: Partial<Record<FactName, (telling: Telling) => Line[]>> = {
  title: (telling) => both("words", "Title", telling, quote),
  text: (telling) => {
    const { moment, about, from } = telling;
    return from === ""
      ? [
          {
            icon: "added",
            pieces: [`${verb("add", telling)} ${stepsIn(moment.after, [about])}`],
          },
        ]
      : both("words", `Step ${numberOf(moment.after, about)}`, telling, quote);
  },
  order: (telling) => [
    {
      icon: "order",
      pieces: [
        `${verb("move", telling)} a step: ${telling.names.get(telling.about) ?? telling.about}`,
      ],
    },
  ],
  priority: (telling) =>
    both("priority", "Priority", telling, (value) => ({
      is: "priority",
      text: PRIORITY_MARKS[value as keyof typeof PRIORITY_MARKS]?.label ?? value,
    })),
  due: (telling) =>
    both("due", "Due", telling, (value) => ({ is: "due", text: dateText(value, telling.today) })),
  category: (telling) =>
    both("category", "Category", telling, (text) => ({ is: "category", text })),
  timeZone: (telling) => both("timeZone", "Time zone", telling, String),
  details: (telling) => {
    const value = (name: string, text: unknown): Piece => ({
      is: "block",
      text: `${name}: ${short(String(text)) || "none"}`,
    });
    return [
      {
        icon: "details",
        pieces: [
          `${verb("change", telling)} the details`,
          value("Before", telling.from),
          value("After", telling.to),
        ],
      },
    ];
  },
  suggestion: (telling) => {
    const { from, to } = telling;
    const words = to ? "Suggestion" : `${verb("remove", telling)} the suggestion`;
    return [{ icon: "suggestion", pieces: [`${words}: ${short(String(to || from))}`] }];
  },
  tags: (telling) =>
    difference<string>("tag", ["tag", "tags"], telling, (tag) => ({
      is: "tag",
      text: tagName(tag),
    })),
  categories: (telling) =>
    difference<string>("category", ["category", "categories"], telling, (text) => ({
      is: "category",
      text,
    })),
  links: (telling) =>
    difference<Link>("link", ["link", "links"], telling, ({ text, url }) => ({
      is: "link",
      text: text || url,
      url,
    })),
  blockedBy: blockerLines,
};

/** What an action did to one to-do or to the list itself. The first line says the most. */
export function linesOf(moment: Moment, naming: Naming): Line[] {
  const { entry, before, after } = moment;
  const { changed } = entry;
  if (isAdded(changed[after.id])) {
    return [{ icon: "added", pieces: [verb("add", naming)] }];
  }
  const turned = (value: boolean) =>
    Object.entries(changed).flatMap(([id, facts]) =>
      id !== after.id && facts.done?.[1] === value && !isAdded(facts) ? [id] : [],
    );
  const [completed, reopened] = [turned(true), turned(false)];
  const steps = (icon: Line["icon"], action: "complete" | "reopen", ids: string[]): Line[] =>
    ids.length ? [{ icon, pieces: [`${verb(action, naming)} ${stepsIn(after, ids)}`] }] : [];
  const lines: Line[] = [
    ...steps("completed", "complete", completed),
    ...steps("reopened", "reopen", reopened),
    ...Object.entries(changed).flatMap(([id, facts]) =>
      Object.entries(facts)
        // A new step says its place and its blockers itself.
        .filter(([fact]) => fact === "text" || id === after.id || !isAdded(facts))
        .flatMap(
          ([fact, [from, to]]) =>
            TELL[fact as FactName]?.({ ...naming, moment, about: id, from, to }) ?? [],
        ),
    ),
  ];
  const [was, is] = [ownStatus(before), ownStatus(after)];
  const { started, done } = changed[after.id] ?? {};
  // One step that gets a to-do going is more worth saying than the status that follows from it.
  const isAboutStatus =
    was !== is &&
    (was === "Done" || is === "Done" || started || completed.length + reopened.length > 1);
  if (isAboutStatus) {
    return [
      { icon: "status", pieces: [{ is: "status", text: was }, " → ", { is: "status", text: is }] },
      ...lines,
    ];
  }
  if (lines.length) {
    return lines;
  }
  // The status says nothing when the to-do around it is not as its History has it.
  if (done) {
    return [{ icon: "status", pieces: [verb(done[1] ? "complete" : "reopen", naming)] }];
  }
  return started
    ? [{ icon: "status", pieces: [verb(started[1] ? "start" : "stop", naming)] }]
    : [{ icon: "gap", pieces: ["This entry doesn’t say what changed"] }];
}
