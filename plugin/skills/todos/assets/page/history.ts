/** The History of a to-do or of the whole list, newest first. */
import { byTime } from "../../scripts/documents";
import type { HistoryRow, Todo } from "../../scripts/list";
import { h, noted, part, setText } from "./dom";
import { createTimeline } from "./timeline";

/** Making one takes long, and a search asks for the day of every row. */
const formats = new Map<string, Intl.DateTimeFormat>();
function formatOf(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale} ${JSON.stringify(options)}`;
  const format = formats.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formats.set(key, format);
  return format;
}

/** The day of a row in the list's time zone, with the year when it is another one. */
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

/** What changed in the whole list: every to-do's History and the list's own. */
export const wholeHistory = (todos: Todo[], own: HistoryRow[]) =>
  byTime([...own, ...todos.flatMap((todo) => todo.history)]);

export type History = {
  rows: HistoryRow[];
  /** Names what a row is about, when the change alone doesn't say it. */
  aboutOf: (row: HistoryRow) => string;
  timeZone: string;
  today: string;
  owner: string;
};

/** From this many rows on, a History has a search. Fewer are read faster than a search is typed. */
export const SEARCH_FROM = 20;

/** The rows that have each word in what they show: the day, the change and what it is about. */
export function search(
  { rows, aboutOf, timeZone, today }: Omit<History, "owner">,
  query: string,
): HistoryRow[] {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);
  if (!words.length) {
    return rows;
  }
  return rows.filter((row) => {
    const text = `${dayOf(row.at, timeZone, today)} ${row.change} ${aboutOf(row)}`.toLowerCase();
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
  field.hidden = last.rows.length < SEARCH_FROM;
  const query = field.hidden ? "" : field.value.trim();
  const rows = search(last, query);
  root.classList.toggle("searching", Boolean(query));
  const none = part(root, ".none");
  none.hidden = rows.length > 0;
  setText(none, query ? "No change has these words." : "Nothing has changed yet.");
  setText(part(root, ".found"), query ? `${rows.length} of ${last.rows.length} changes` : "");
  const lineAt = (index: number) => {
    const row = rows[index];
    if (!row) {
      throw new Error(`The History has no row ${index}`);
    }
    return { ...row, day: dayOf(row.at, last.timeZone, last.today), about: last.aboutOf(row) };
  };
  timeline.draw({ owner: `${last.owner} ${query}`, count: rows.length, lineAt });
}

/** `fromTop` is for a History that has a drawer of its own. */
export function createHistory(field: SearchField, fromTop = false) {
  const box = h("div", { class: "timeline" });
  const root = h(
    "div",
    { class: "history-rows" },
    h("acme-text", { class: "found sr", role: "status" }),
    box,
    h("acme-text", { class: "none", color: "var(--text-2)" }),
  );
  const timeline = createTimeline(box, fromTop);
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
