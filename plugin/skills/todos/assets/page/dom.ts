/** Small helpers to draw with. They change what is there instead of drawing it again, so focus and scroll stay. */

/** An element of the page by its ID. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector(`#${id}`) as T;

/** A part that the page's own code or template always puts there. One that is missing is a mistake, so it says which. */
export function part<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) {
    throw new Error(`The page has no ${selector}`);
  }
  return found;
}

/** The same, for what stands around an element. */
export function around(element: Element, selector: string): HTMLElement {
  const found = element.closest<HTMLElement>(selector);
  if (!found) {
    throw new Error(`Nothing around this element is ${selector}`);
  }
  return found;
}

/** What an element was marked with when it was drawn, such as the to-do that it shows. */
export function markOf(element: HTMLElement, name: string): string {
  const mark = element.dataset[name];
  if (mark === undefined) {
    throw new Error(`The element has no mark "${name}"`);
  }
  return mark;
}

/** What the page noted about an element when it made or drew it. */
export function noted<T>(notes: WeakMap<HTMLElement, T>, element: HTMLElement): T {
  const note = notes.get(element);
  if (note === undefined) {
    throw new Error("Nothing is noted about this element");
  }
  return note;
}

/** A drawer, a dialog or a menu. */
export type Openable = HTMLElement & { open: boolean };

export type Child = Node | string | false | undefined;

/** Makes an element. Text is always text, so nothing a list holds can turn into markup. */
export function h(
  tag: string,
  attributes: Record<string, string | boolean> = {},
  ...children: Child[]
): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false) {
      element.setAttribute(name, value === true ? "" : value);
    }
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

/** The width from which each band of the design system starts, in rem (`defaultBreakpoints` of 0.3.3). */
export const BANDS = {
  compact: 0,
  medium: 37.5,
  expanded: 52.5,
  large: 75,
  extraLarge: 100,
} as const;
export type Band = keyof typeof BANDS;

/** Each query is made once, and asked again as often as needed. */
const bandQueries = new Map<Band, MediaQueryList>();
function bandQuery(band: Band) {
  const made = bandQueries.get(band);
  if (made) {
    return made;
  }
  const query = matchMedia(`(min-width: ${BANDS[band]}rem)`);
  bandQueries.set(band, query);
  return query;
}

/** Whether the screen is at least as wide as a band. */
export const isAtLeast = (band: Band) => bandQuery(band).matches;

/** Says each time that the screen moves into another band. */
export function followBands(change: () => void) {
  for (const band of Object.keys(BANDS) as Band[]) {
    if (band !== "compact") {
      bandQuery(band).addEventListener("change", change);
    }
  }
}

/** A phone is narrower than the band medium, the same as in the styles. */
export const isPhone = () => !isAtLeast("medium");

/** Hides or shows an element when that is new. Writing the same again makes menus read their theme again (RES-005). */
export function setHidden(element: HTMLElement, hidden: boolean) {
  if (element.hidden !== hidden) {
    element.hidden = hidden;
  }
}

/** Sets an element's words when they are new. Writing the same ones again costs a layout. */
export function setText(element: Element, text: string) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

/** Sets an attribute when it is new. Some components measure themselves again after every write, also of the same value. */
export function setAttribute(element: Element, name: string, value: string) {
  if (element.getAttribute(name) !== value) {
    element.setAttribute(name, value);
  }
}

/** Makes a parent hold one child for each item, in order, and keeps the ones it already has. `removed` gets the ones it takes out. */
export function keyed<T>(
  parent: Element,
  items: readonly T[],
  key: (item: T, index: number) => string,
  create: (item: T, name: string) => HTMLElement,
  update?: (element: HTMLElement, item: T) => void,
  removed?: (element: HTMLElement) => void,
) {
  const names = items.map((item, index) => key(item, index));
  const wanted = new Set(names);
  // What goes goes first. Otherwise each child that stays would be put in again before it, and its components would connect again.
  const old = new Map<string, HTMLElement>();
  for (const child of [...parent.children] as HTMLElement[]) {
    const name = child.dataset.key;
    if (name !== undefined && wanted.has(name) && !old.has(name)) {
      old.set(name, child);
    } else {
      child.remove();
      removed?.(child);
    }
  }
  let place = parent.firstElementChild;
  for (const [index, item] of items.entries()) {
    const name = names[index] as string;
    const element = old.get(name) ?? create(item, name);
    element.dataset.key = name;
    old.delete(name);
    update?.(element, item);
    if (element === place) {
      place = place.nextElementSibling;
    } else if (place) {
      place.before(element);
    } else {
      parent.append(element);
    }
  }
}

/**
 * Elements that were taken out, for the next ones that are needed. The design
 * system (0.3.3) never lets go of some of its elements, such as icons and badges,
 * and each would keep everything around it in memory (RES-006).
 */
export function createSpares() {
  const spares: HTMLElement[] = [];
  return {
    take: (create: () => HTMLElement) => spares.pop() ?? create(),
    putAside: (element: HTMLElement) => {
      spares.push(element);
    },
  };
}

const parts = new WeakMap<Element, Map<string, HTMLElement>>();

/** Like `keyed`, for the parts inside an element: one that was taken out comes back when its key does. */
export function keyedParts<T>(
  parent: Element,
  items: readonly T[],
  key: (item: T, index: number) => string,
  create: (item: T) => HTMLElement,
  update?: (element: HTMLElement, item: T) => void,
) {
  const known = parts.get(parent) ?? new Map<string, HTMLElement>();
  parts.set(parent, known);
  keyed(
    parent,
    items,
    key,
    (item, name) => {
      const element = known.get(name) ?? create(item);
      known.set(name, element);
      return element;
    },
    update,
  );
}

/** Whether an element has to be drawn again to show this. It remembers what it was asked last. */
export function isNew(element: Element, shows: unknown) {
  const { dataset } = element as HTMLElement;
  const mark = JSON.stringify(shows);
  if (dataset.shows === mark) {
    return false;
  }
  dataset.shows = mark;
  return true;
}

/** Fills an element again only when what it shows has changed. */
export function fill(element: Element, shows: unknown, ...children: Child[]) {
  if (isNew(element, shows)) {
    element.replaceChildren(...children.filter((child): child is Node | string => Boolean(child)));
  }
}

/** Where the link of a to-do in the list is, which has its focus. */
export const linkOf = (id: string) => `#list [data-todo="${CSS.escape(id)}"] a`;

/** In the map the title of a to-do is a button of the design system's, inside its node. */
export const mapTitleOf = (id: string) =>
  document
    .querySelector(`acme-flow-node[data-todo="${CSS.escape(id)}"]`)
    ?.shadowRoot?.querySelector<HTMLElement>('[part="label"]') ?? undefined;

/** Puts the focus on a to-do of the list, unless something else has it. */
export function focusTodo(id: string) {
  const { activeElement } = document;
  // A dialog or a drawer that closed keeps the focus when what it came from is gone.
  if (activeElement === document.body || activeElement?.matches("acme-dialog, acme-drawer")) {
    const title = document.querySelector<HTMLElement>(linkOf(id)) ?? mapTitleOf(id);
    title?.focus({ preventScroll: true });
  }
}
