/** The marks and links that every view shows for a to-do. */
import type { Link } from "../../scripts/list";
import { todoOf } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import type { Due } from "./arrange";
import { h, part, setAttribute, setText } from "./dom";
import type { Child } from "./dom";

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
    if (!index) {
      return [link];
    }
    return [index === links.length - 1 ? " and " : ", ", link];
  });

const STATUS_VARIANTS = {
  "To do": "gray",
  "In progress": "blue",
  Blocked: "red",
  Done: "green",
} as const;

/** Says that a badge opens a menu. */
const arrow = () => h("acme-keyboard-arrow-down-icon", { slot: "end", size: "14" });
const opensMenu = (mark: Element) => Boolean(mark.closest("acme-menu-trigger"));

const badge = (...children: Child[]) =>
  h("acme-badge", { size: "small", contrast: "low" }, ...children, h("span", { class: "words" }));

/** Changes what a badge says. The badge itself stays, because the design system never lets go of one (RES-006). */
export function updateBadge(element: Element, text: string, variant: string) {
  setText(part(element, ".words"), text);
  setAttribute(element, "variant", variant);
}

/** Where a to-do stands. Its badge has a dot, and the badge of the priority has none, so the two never look alike. */
export const updateStatusMark = (mark: Element, status: Status) =>
  updateBadge(mark, status, STATUS_VARIANTS[status]);
export const statusMark = (status: Status) => {
  const mark = badge(h("span", { slot: "start", class: "dot" }));
  updateStatusMark(mark, status);
  return mark;
};

/** The class keeps a category's name as the person wrote it. A badge gives other words a capital each. */
export function createCategory() {
  const mark = badge();
  mark.classList.add("category-mark");
  return mark;
}
export const updateCategory = (mark: Element, category: string) =>
  updateBadge(mark, category, "gray");

/** Amber is the design system's warning color. Its badges name colors and not meanings. */
const DUE_VARIANTS = { urgent: "red", close: "amber", later: "gray" } as const;

/** When a to-do is due. Only a date that is close, today or late gets a color. */
export const createDue = () => badge(h("acme-event-icon", { slot: "start" }));
export const updateDue = (mark: Element, { text, level }: Due) =>
  updateBadge(mark, text, DUE_VARIANTS[level]);

/** A tag without the # that marks it in the list, because its place on the page says that it is one. */
export const tagName = (tag: string) => tag.replace(/^#/u, "");

/** Both marks of a to-do. `updateMarks` finds them anywhere in what it is given. */
export const createStatus = () => h("span", { class: "status" });
export function createPriority() {
  const mark = badge();
  mark.classList.add("priority");
  return mark;
}

/** Only a mark in a menu gets the arrow, which is known once it stands there. */
function addArrow(mark: Element) {
  if (opensMenu(mark) && !mark.querySelector("[slot=end]")) {
    mark.append(arrow());
  }
}

/** Says how urgent a to-do is. A done one has nothing urgent left. */
export function updatePriority(mark: HTMLElement, { status, priority }: WorkedTodo) {
  const { label, variant } = PRIORITY_MARKS[priority] ?? PRIORITY_MARKS.P2;
  mark.hidden = status === "Done";
  updateBadge(mark, label, variant);
  addArrow(mark);
  mark.title = `Priority ${priority}`;
}

export function updateStatus(mark: Element, { status }: WorkedTodo) {
  if (!mark.firstElementChild) {
    mark.append(statusMark(status));
  }
  const inside = part(mark, "acme-badge");
  updateStatusMark(inside, status);
  addArrow(inside);
}

export function updateMarks(element: Element, todo: WorkedTodo) {
  updateStatus(part(element, ".status"), todo);
  updatePriority(part(element, ".priority"), todo);
}

/** Whether an address leads out of the list. Only such a link gets the icon, and opens in a new tab. */
export function isExternal(url: string) {
  const to = URL.parse(url, location.href);
  return to !== null && /^https?:$/u.test(to.protocol) && to.origin !== location.origin;
}

const externalIcon = () => h("acme-open-in-new-icon", { size: "14" });

/** Makes a link that something else drew look and work like the other external ones. */
export function markExternal(link: HTMLAnchorElement) {
  if (link.target || !isExternal(link.getAttribute("href") ?? "")) {
    return;
  }
  Object.assign(link, { target: "_blank", rel: "noopener" });
  link.append("\u00A0", externalIcon());
}

/** A link to somewhere else, with the icon that says so. Without a web address it is only its words. */
export const linkOut = (
  { text, url }: Link,
  name: Node | string = text,
  icon: () => HTMLElement = externalIcon,
) =>
  isExternal(url)
    ? h("a", { href: url, target: "_blank", rel: "noopener" }, name, "\u00A0", icon())
    : h("span", {}, name);
