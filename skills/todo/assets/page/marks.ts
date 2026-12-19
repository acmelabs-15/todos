/** The marks and links that every view shows for a to-do. */
import type { Link } from "../../scripts/list";
import { type Status, todoOf, type WorkedTodo } from "../../scripts/todo-rules";
import type { Due } from "./arrange";
import { fill, h, setAttribute } from "./dom";

export const PRIORITY_MARKS = {
  P0: { label: "Today", variant: "red" },
  P1: { label: "Now", variant: "amber" },
  P2: { label: "Soon", variant: "gray" },
  P3: { label: "Someday", variant: "gray" },
} as const;

/** A link to the detail of the to-do that an ID belongs to. */
export const linkToTodo = (id: string, names: Map<string, string>) =>
  h("a", { href: `#${todoOf(id)}` }, names.get(id) ?? id);

/** Puts words between links: "Pick a park, Buy a blanket and Sweep". */
export const inWords = (links: Node[]) =>
  links.flatMap((link, index) => {
    if (!index) return [link];
    return [index === links.length - 1 ? " and " : ", ", link];
  });

const STATUS_VARIANTS = { "To do": "gray", "In progress": "blue", Blocked: "red", Done: "green" } as const;

/** Says that a badge opens a menu. */
const arrow = () => h("acme-keyboard-arrow-down-icon", { slot: "end", size: "14" });
const opensMenu = (mark: Element) => Boolean(mark.closest("acme-menu-trigger"));

/** Where a to-do stands. Its badge has a dot, and the badge of the priority has none, so the two never look alike. */
export const statusMark = (status: Status, withArrow = false) =>
  h("acme-badge", { size: "small", contrast: "low", variant: STATUS_VARIANTS[status] }, h("span", { slot: "start", class: "dot" }), status, withArrow && arrow());

export const categoryMark = (category: string) => h("acme-badge", { class: "category-mark", size: "small", contrast: "low" }, category);

/** When a to-do is due. Only an urgent date gets a color. */
export const dueMark = ({ text, urgent }: Due) =>
  h("acme-badge", { size: "small", contrast: "low", variant: urgent ? "red" : "gray" }, h("acme-event-icon", { slot: "start" }), text);

/** A tag without the # that marks it in the doc, because its place on the page says that it is one. */
export const tagName = (tag: string) => tag.replace(/^#/, "");

/** Both marks of a to-do. `updateMarks` finds them anywhere in what it is given. */
export const createStatus = () => h("span", { class: "status" });
export const createPriority = () => h("acme-badge", { class: "priority", size: "small", contrast: "low" });

/** Says how urgent a to-do is. A done one has nothing urgent left. */
export function updatePriority(badge: HTMLElement, { status, priority }: WorkedTodo) {
  const { label, variant } = PRIORITY_MARKS[priority] ?? PRIORITY_MARKS.P2;
  badge.hidden = status === "Done";
  setAttribute(badge, "variant", variant);
  fill(badge, label, label, opensMenu(badge) && arrow());
  badge.title = `Priority ${priority}`;
}

export const updateStatus = (mark: Element, { status }: WorkedTodo) => fill(mark, status, statusMark(status, opensMenu(mark)));

export function updateMarks(element: Element, todo: WorkedTodo) {
  updateStatus(element.querySelector(".status")!, todo);
  updatePriority(element.querySelector(".priority")!, todo);
}

/** Whether an address leads out of the list. Only such a link gets the icon, and opens in a new tab. */
export function isExternal(url: string) {
  const to = URL.parse(url, location.href);
  return /^https?:$/.test(to?.protocol ?? "") && to!.origin !== location.origin;
}

const externalIcon = () => h("acme-open-in-new-icon", { size: "14" });

/** Makes a link that something else drew look and work like the other external ones. */
export function markExternal(link: HTMLAnchorElement) {
  if (link.target || !isExternal(link.getAttribute("href") ?? "")) return;
  Object.assign(link, { target: "_blank", rel: "noopener" });
  link.append("\u00a0", externalIcon());
}

/** A link to somewhere else, with the icon that says so. Without a web address it is only its words. */
export const linkOut = ({ text, url }: Link, name: Node | string = text) =>
  isExternal(url)
    ? h("a", { href: url, target: "_blank", rel: "noopener" }, name, "\u00a0", externalIcon())
    : h("span", {}, name);
