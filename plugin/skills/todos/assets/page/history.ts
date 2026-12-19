/** History as a timeline. */
import { ids } from "../../scripts/doc-format";
import type { HistoryRow } from "../../scripts/list";
import { fill, h, part, setText } from "./dom";

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );

/** Names the IDs of a History row the way a person says it: "Pick a park, Buy a blanket and 6 more". */
export function nameIds(named: string, names: Map<string, string>) {
  const all = ids(named).map((id) => names.get(id) ?? id);
  return all.length > 3
    ? `${all.slice(0, 2).join(", ")} and ${all.length - 2} more`
    : all.join(", ");
}

/** One change in a timeline. `about` says what changed, when the change alone doesn't. */
const event = ({ date, change }: HistoryRow, about: string) =>
  h(
    "acme-timeline-item",
    {},
    h("time", { slot: "date", datetime: date }, shortDate(date)),
    h("acme-heading", { slot: "heading", as: "h3", class: "text-heading-14" }, change),
    about && h("acme-text", { slot: "description", color: "var(--text-2)" }, about),
  );

export const createHistory = () => [
  h("acme-timeline"),
  h("acme-text", { class: "older", color: "var(--text-2)" }),
];

/** Fills what `createHistory` made, wherever it stands. `aboutOf` names what a row is about. */
export function updateHistory(
  root: HTMLElement,
  rows: HistoryRow[],
  aboutOf: (row: HistoryRow) => string,
  hasOlder: boolean,
) {
  const events = rows.map((row) => ({ row, about: aboutOf(row) }));
  fill(part(root, "acme-timeline"), events, ...events.map(({ row, about }) => event(row, about)));
  const older = root.querySelector(".older") as HTMLElement;
  older.hidden = !hasOlder && rows.length > 0;
  setText(older, rows.length ? "Older changes are in the doc." : "Nothing has changed yet.");
}
