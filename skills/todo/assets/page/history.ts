/** History as a timeline. */
import { ids } from "../../scripts/doc-format";
import type { HistoryRow } from "../../scripts/list";
import { fill, h, setText } from "./dom";

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Names the IDs of a History row the way a person says it: "Pick a park, Buy a blanket and 6 more". */
export function nameIds(named: string, names: Map<string, string>) {
  const all = ids(named).map((id) => names.get(id) ?? id);
  return all.length > 3 ? `${all.slice(0, 2).join(", ")} and ${all.length - 2} more` : all.join(", ");
}

/** One change in a timeline. `about` says what changed, when the change alone doesn't. */
const event = ({ date, change }: HistoryRow, about: string) =>
  h("acme-timeline-item", {},
    h("time", { slot: "date", datetime: date }, shortDate(date)),
    h("h3", { slot: "heading" }, change),
    about && h("span", { slot: "description" }, about),
  );

/** History as a timeline in a section that starts closed. `aboutOf` names what a row is about. */
export function drawHistory(root: HTMLElement, rows: HistoryRow[], name: string, aboutOf: (row: HistoryRow) => string, hasOlder: boolean) {
  root.hidden = !rows.length;
  if (!root.firstElementChild) {
    root.append(
      h("acme-collapsible", {},
        h("acme-collapsible-trigger"),
        h("acme-collapsible-content", {}, h("acme-timeline"), h("p", { class: "older" }, "Older changes are in the doc.")),
      ),
    );
  }
  setText(root.querySelector("acme-collapsible-trigger")!, name);
  (root.querySelector(".older") as HTMLElement).hidden = !hasOlder;
  const events = rows.map((row) => ({ row, about: aboutOf(row) }));
  fill(root.querySelector("acme-timeline")!, events, ...events.map(({ row, about }) => event(row, about)));
}
