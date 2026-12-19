/** Small helpers to draw with. They change what is there instead of drawing it again, so focus and scroll stay. */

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

/** Makes a parent hold one child for each item, in order, and keeps the ones it already has. */
export function keyed<T>(
  parent: Element,
  items: T[],
  key: (item: T) => string,
  create: (item: T) => HTMLElement,
  update: (element: HTMLElement, item: T) => void,
) {
  const old = new Map([...parent.children].map((child) => [(child as HTMLElement).dataset.key, child as HTMLElement]));
  let place = parent.firstElementChild;
  for (const item of items) {
    const element = old.get(key(item)) ?? create(item);
    element.dataset.key = key(item);
    old.delete(key(item));
    update(element, item);
    if (element === place) place = place.nextElementSibling;
    else parent.insertBefore(element, place);
  }
  for (const element of old.values()) element.remove();
}

/** Fills an element again only when what it shows has changed. */
export function fill(element: Element, shows: unknown, ...children: Child[]) {
  const mark = JSON.stringify(shows);
  const holder = element as HTMLElement;
  if (holder.dataset.shows === mark) return;
  holder.dataset.shows = mark;
  element.replaceChildren(...children.filter((child): child is Node | string => Boolean(child)));
}
