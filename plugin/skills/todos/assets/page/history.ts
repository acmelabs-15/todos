/** The History of a to-do or of the whole list, newest first. */
import { byTime } from "../../scripts/documents";
import type { Moment } from "../../scripts/history";
import type { Todo } from "../../scripts/list";
import { PERSON } from "./changes";
import { h, noted, part, setText } from "./dom";
import type { Effect } from "./effects";
import { momentsOf } from "./moments";
import { mayRevert, revertedBy } from "./revert";
import { createTimeline } from "./timeline";
import type { Line } from "./timeline";
import { factName, wordsOf } from "./words";
import type { Naming, Words } from "./words";

/** Making one takes long, and a search asks for the day of every entry. */
const formats = new Map<string, Intl.DateTimeFormat>();
function formatOf(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale} ${JSON.stringify(options)}`;
  const format = formats.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formats.set(key, format);
  return format;
}

/** The day of an entry in the list's time zone, with the year when it is another one. */
export function dayOf(at: string, timeZone: string, today: string) {
  const zone = { timeZone: timeZone || undefined };
  const date = formatOf("en-CA", zone).format(new Date(at));
  const isThisYear = date.slice(0, 4) === today.slice(0, 4);
  return formatOf("en-US", {
    ...zone,
    month: "short",
    day: "numeric",
    ...(!isThisYear && { year: "numeric" }),
  }).format(new Date(at));
}

/** One thing that a History shows: an action, or what another to-do's action did to this one. */
export type Item = { at: string; todo: Todo } & (
  | { moment: Moment; effect?: undefined }
  | { effect: Effect; moment?: undefined }
);

const itemsOf = (todo: Todo): Item[] =>
  momentsOf(todo).map((moment) => ({ at: moment.entry.at, todo, moment }));

/** What happened to one to-do, also by way of the ones that block it. */
export const ownHistory = (todo: Todo, effects: Effect[]) =>
  byTime([
    // Of one moment, what followed from an action is the newer part.
    ...effects
      .filter((effect) => effect.todo === todo.id)
      .map((effect): Item => ({ at: effect.at, todo, effect })),
    ...itemsOf(todo),
  ]);

/** What happened in the whole list. What an action did to others stands in the action itself. */
export const wholeHistory = (todos: Todo[], list: Todo) =>
  byTime([...itemsOf(list), ...todos.flatMap(itemsOf)]);

export type History = Naming & {
  items: Item[];
  effects: Effect[];
  /** Says which to-do each entry is about. In a to-do's own History that is clear. */
  isWhole: boolean;
  timeZone: string;
  owner: string;
};

const title = (names: Naming["names"], id: string) => names.get(id) ?? id;

/** What stands in an entry, with the words of the one that it took back. */
function wordsIn(todo: Todo, moment: Moment, naming: Naming): Words {
  const own = wordsOf(moment, naming);
  const { reverts } = moment.entry;
  const old = reverts && momentsOf(todo).find(({ entry }) => entry.at === reverts);
  if (!old) {
    return own;
  }
  // Taken back twice, it is there again.
  const isBack = Boolean(old.entry.reverts);
  const base = isBack
    ? (momentsOf(todo).find(({ entry }) => entry.at === old.entry.reverts) ?? old)
    : old;
  return {
    head: `${isBack ? "Brought back" : "Reverted"}: ${wordsOf(base, naming).head}`,
    lines: [{ words: own.head }, ...own.lines],
  };
}

function lineOf(item: Item, history: History): Line {
  const { names, effects, timeZone, today, isWhole } = history;
  const { at, todo, moment, effect } = item;
  const when = { at, day: dayOf(at, timeZone, today) };
  if (effect) {
    return {
      ...when,
      by: "",
      about: undefined,
      head: effect.blocked ? "Blocked again" : "Unblocked",
      lines: [
        {
          words: `${title(names, effect.by)} is ${effect.blocked ? "open again" : "done"}`,
          to: effect.by,
        },
      ],
    };
  }
  const { by, reverts, because } = moment.entry;
  const isList = todo.id === "list";
  const { head, lines } = wordsIn(todo, moment, history);
  const followed = effects
    .filter((each) => each.at === at && each.by === todo.id)
    .map((each) => ({
      words: each.blocked
        ? `Blocked again: ${title(names, each.todo)}`
        : `Unblocked: ${title(names, each.todo)}`,
      to: each.todo,
    }));
  const gaps = new Set(
    moment.unexplained.map(
      ({ id, fact }) => `${factName(todo, id, fact)} changed after this without an entry`,
    ),
  );
  const cause = because && {
    words: `Together with ${title(names, because)}`,
    to: because,
  };
  const reverted = isList ? undefined : revertedBy(todo).get(at);
  return {
    ...when,
    by: by === PERSON ? "" : by,
    about: isWhole
      ? {
          words: isList ? "The list itself" : title(names, todo.id),
          to: isList ? undefined : todo.id,
        }
      : undefined,
    head,
    lines: [
      ...lines,
      ...followed,
      ...(cause ? [cause] : []),
      ...[...gaps].map((words) => ({ words })),
    ],
    owner: todo.id,
    reverts: reverts || undefined,
    reverted,
    canRevert: !isList && !reverted && mayRevert(todo, at),
  };
}

/** From this many entries on, a History has a search. Fewer are read faster than a search is typed. */
export const SEARCH_FROM = 20;

/** The entries that have each word in what they show. */
export function search(history: History, query: string): Item[] {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);
  if (!words.length) {
    return history.items;
  }
  return history.items.filter((item) => {
    const { day, by, about, head, lines } = lineOf(item, history);
    const text = [day, by, about?.words, head, ...lines.map((line) => line.words)]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

type SearchField = HTMLElement & { value: string };

export const createHistorySearch = () =>
  h("acme-search", {
    class: "history-search",
    size: "small",
    placeholder: "Search the history",
    "aria-label": "Search the history",
  }) as SearchField;

/** A History in its box: the search is somewhere above it, where it stays in sight. */
type Kept = {
  timeline: ReturnType<typeof createTimeline>;
  field: SearchField;
  last?: History;
};
const kept = new WeakMap<HTMLElement, Kept>();

function drawRows(root: HTMLElement) {
  const { timeline, field, last } = noted(kept, root);
  if (!last) {
    return;
  }
  field.hidden = last.items.length < SEARCH_FROM;
  const query = field.hidden ? "" : field.value.trim();
  const items = search(last, query);
  root.classList.toggle("searching", Boolean(query));
  const none = part(root, ".none");
  none.hidden = items.length > 0;
  setText(none, query ? "No entry has these words." : "Nothing has changed yet.");
  setText(part(root, ".found"), query ? `${items.length} of ${last.items.length} entries` : "");
  const lineAt = (index: number) => {
    const item = items[index];
    if (!item) {
      throw new Error(`The History has no entry ${index}`);
    }
    return lineOf(item, last);
  };
  timeline.draw({ owner: `${last.owner} ${query}`, count: items.length, lineAt });
}

/** `fromTop` is for a History that has a drawer of its own. `revert` gets the to-do and the time of an entry. */
export function createHistory(
  field: SearchField,
  revert: (id: string, at: string) => void,
  fromTop = false,
) {
  const box = h("div", { class: "timeline" });
  const root = h(
    "div",
    { class: "history-rows" },
    h("acme-text", { class: "found sr", role: "status" }),
    box,
    h("acme-text", { class: "none", color: "var(--text-2)" }),
  );
  const timeline = createTimeline(box, {
    fromTop,
    revert,
    find(id, at) {
      // A search can hide the entry that a link leads to.
      if (field.value) {
        field.value = "";
        drawRows(root);
      }
      const { last } = noted(kept, root);
      return (
        last?.items.findIndex((item) => item.moment && item.todo.id === id && item.at === at) ?? -1
      );
    },
  });
  kept.set(root, { timeline, field });
  field.addEventListener("acme-input", () => {
    drawRows(root);
    timeline.toTop();
  });
  return root;
}

/** Draws what `createHistory` made. The search starts over for another to-do. */
export function updateHistory(root: HTMLElement, shown: History) {
  const own = noted(kept, root);
  if (own.last?.owner !== shown.owner) {
    own.field.value = "";
  }
  own.last = shown;
  drawRows(root);
}
