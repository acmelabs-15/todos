/** Draws what stands around the to-dos: filters, sync state, messages and History. */
import type { HistoryRow } from "../../scripts/list";
import { fill, h, keyed } from "./dom";

export interface FilterView {
  categories: { name: string; open: number }[];
  category: string;
  tags: string[];
  chosenTags: string[];
}

export interface FilterActions {
  category(name: string): void;
  tag(name: string, chosen: boolean): void;
}

export function drawFilters(root: HTMLElement, view: FilterView, actions: FilterActions) {
  if (root.querySelector(".bones")) {
    root.replaceChildren(
      h("section", {}, h("h2", {}, "Categories"), h("ul", { class: "categories" })),
      h("section", { class: "tag-section" }, h("h2", {}, "Tags"), h("div", { class: "tags" })),
    );
  }
  const total = view.categories.reduce((sum, category) => sum + category.open, 0);
  keyed(root.querySelector(".categories")!, [{ name: "", open: total }, ...view.categories], (category) => category.name || "everything",
    ({ name }) => {
      const button = h("button", { type: "button", class: "category" }, h("span", {}, name || "Everything"), h("span"));
      button.addEventListener("click", () => actions.category(name));
      return h("li", {}, button);
    },
    (element, { name, open }) => {
      const button = element.firstElementChild!;
      button.setAttribute("aria-pressed", String(name === view.category));
      button.setAttribute("aria-label", `${name || "Everything"}, ${open} open`);
      button.lastElementChild!.textContent = String(open);
    });
  (root.querySelector(".tag-section") as HTMLElement).hidden = !view.tags.length;
  keyed(root.querySelector(".tags")!, view.tags, (tag) => tag,
    (tag) => {
      const button = h("acme-toggle-button", { size: "small", variant: "secondary" }, tag);
      button.addEventListener("acme-change", (event) => actions.tag(tag, (event as CustomEvent<{ pressed: boolean }>).detail.pressed));
      return button;
    },
    (button, tag) => ((button as HTMLElement & { pressed: boolean }).pressed = view.chosenTags.includes(tag)));
}

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** Names the IDs of a History row the way a person says it: "Pick a park, Buy a blanket and 6 more". */
export function nameIds(ids: string, names: Map<string, string>) {
  const all = ids.split(/,\s*/).map((id) => names.get(id) ?? id);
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
  root.querySelector("acme-collapsible-trigger")!.textContent = name;
  (root.querySelector(".older") as HTMLElement).hidden = !hasOlder;
  const events = rows.map((row) => ({ row, about: aboutOf(row) }));
  fill(root.querySelector("acme-timeline")!, events, ...events.map(({ row, about }) => event(row, about)));
}

export interface SyncLook {
  kind: "busy" | "success" | "info" | "warning" | "error";
  text: string;
  /** The button's label, when the person can do something. */
  action?: string;
  acting?: boolean;
}

export function drawSync(output: HTMLElement, button: HTMLElement, look: SyncLook) {
  fill(output, [look.kind, look.text],
    look.kind === "busy"
      ? h("span", { class: "tools" }, h("acme-spinner", { size: "small" }), look.text)
      : h("acme-status", { value: look.kind, variant: look.kind, label: look.text }),
  );
  button.hidden = !look.action;
  if (look.action) button.textContent = look.action;
  button.toggleAttribute("loading", Boolean(look.acting));
}

/** A message over the list. No message takes it away. */
export function drawNotice(root: HTMLElement, notice?: { variant: "error" | "warning"; heading: string; text: string }) {
  fill(root, notice ?? null,
    notice && h("acme-alert", { variant: notice.variant, role: "alert", heading: notice.heading }, notice.text));
}

export function drawEmpty(root: HTMLElement, heading: string, text: string, action?: { label: string; run: () => void }) {
  const button = action && h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, action.label);
  button?.addEventListener("click", action!.run);
  root.replaceChildren(
    h("acme-empty-state", { "data-key": "empty" }, h("h2", { slot: "heading" }, heading), h("p", { slot: "description" }, text), button),
  );
}
