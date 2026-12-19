/** The History of a to-do or of the whole list, newest first. */
import { byTime } from "../../scripts/documents";
import type { HistoryRow, Todo } from "../../scripts/list";
import { h, noted, part } from "./dom";
import { createTimeline } from "./timeline";

/** The day of a row in the list's time zone, with the year when it is another one. */
export function dayOf(at: string, timeZone: string, today: string) {
  const zone = { timeZone: timeZone || undefined };
  const date = new Intl.DateTimeFormat("en-CA", zone).format(new Date(at));
  const isThisYear = date.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat("en-US", {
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

/** The timeline in each box that `createHistory` made. */
const timelines = new WeakMap<HTMLElement, ReturnType<typeof createTimeline>>();

/** `fromTop` is for a History that has a drawer of its own. */
export function createHistory(fromTop = false) {
  const box = h("div", { class: "timeline" });
  timelines.set(box, createTimeline(box, fromTop));
  return [
    box,
    h("acme-text", { class: "none", color: "var(--text-2)" }, "Nothing has changed yet."),
  ];
}

/** Draws what `createHistory` made, wherever it stands. */
export function updateHistory(
  root: HTMLElement,
  { rows, aboutOf, timeZone, today, owner }: History,
) {
  part(root, ".none").hidden = rows.length > 0;
  const lineAt = (index: number) => {
    const row = rows[index];
    if (!row) {
      throw new Error(`The History has no row ${index}`);
    }
    return { ...row, day: dayOf(row.at, timeZone, today), about: aboutOf(row) };
  };
  noted(timelines, part(root, ".timeline")).draw({ owner, count: rows.length, lineAt });
}
