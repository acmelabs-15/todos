/** Small helpers to draw with. They change what is there instead of drawing it again, so focus and scroll stay. */

/** An element of the page by its ID. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** A drawer, a dialog or a menu. */
export type Openable = HTMLElement & { open: boolean };

export type Child = Node | string | false | undefined;

/** Makes an element. Text is always text, so nothing a list holds can turn into markup. */
export function h(tag: string, attributes: Record<string, string | boolean> = {}, ...children: Child[]): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false) element.setAttribute(name, value === true ? "" : value);
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

/** The width of a phone, the same as in the styles. */
export const PHONE = "(max-width: 37.4375rem)";
export const isPhone = () => matchMedia(PHONE).matches;

/** Sets an element's words when they are new. Writing the same ones again costs a layout. */
export function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

/** Sets an attribute when it is new. Some components measure themselves again after every write, also of the same value. */
export function setAttribute(element: Element, name: string, value: string) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

/** Makes a parent hold one child for each item, in order, and keeps the ones it already has. `removed` gets the ones it takes out. */
export function keyed<T>(
  parent: Element,
  items: T[],
  key: (item: T, index: number) => string,
  create: (item: T, name: string) => HTMLElement,
  update: (element: HTMLElement, item: T) => void,
  removed: (element: HTMLElement) => void = () => {},
) {
  const old = new Map([...parent.children].map((child) => [(child as HTMLElement).dataset.key, child as HTMLElement]));
  let place = parent.firstElementChild;
  for (const [index, item] of items.entries()) {
    const name = key(item, index);
    const element = old.get(name) ?? create(item, name);
    element.dataset.key = name;
    old.delete(name);
    update(element, item);
    if (element === place) place = place.nextElementSibling;
    else parent.insertBefore(element, place);
  }
  for (const element of old.values()) {
    element.remove();
    removed(element);
  }
}

/**
 * Elements that were taken out, for the next ones that are needed. The design
 * system (0.3.3) never lets go of some of its elements, such as icons and badges,
 * and each would keep everything around it in memory (RES-006).
 */
export function createSpares() {
  const spares: HTMLElement[] = [];
  return { take: (create: () => HTMLElement) => spares.pop() ?? create(), putAside: (element: HTMLElement) => void spares.push(element) };
}

const parts = new WeakMap<Element, Map<string, HTMLElement>>();

/** Like `keyed`, for the parts inside an element: one that was taken out comes back when its key does. */
export function keyedParts<T>(parent: Element, items: T[], key: (item: T, index: number) => string, create: (item: T) => HTMLElement, update: (element: HTMLElement, item: T) => void = () => {}) {
  const known = parts.get(parent) ?? new Map<string, HTMLElement>();
  parts.set(parent, known);
  keyed(parent, items, key, (item, name) => {
    const part = known.get(name) ?? create(item);
    known.set(name, part);
    return part;
  }, update);
}

/** Whether an element has to be drawn again to show this. It remembers what it was asked last. */
export function isNew(element: Element, shows: unknown) {
  const { dataset } = element as HTMLElement;
  const mark = JSON.stringify(shows);
  if (dataset.shows === mark) return false;
  dataset.shows = mark;
  return true;
}

/** Fills an element again only when what it shows has changed. */
export function fill(element: Element, shows: unknown, ...children: Child[]) {
  if (isNew(element, shows)) element.replaceChildren(...children.filter((child): child is Node | string => Boolean(child)));
}
