/**
 * The cards of the List view. TanStack Virtual works out which ones are near the
 * screen and where they stand, and only those are in the page (DEC-026).
 */
import type * as Virtual from "@tanstack/virtual-core";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { CardGroup } from "./arrange";
import { drawCards, type DrawContext, headingId, type TodoActions } from "./card";
import { isPhone } from "./dom";

let virtual: typeof Virtual | undefined;

/** Loads the package. Without it the list still shows, with every card in the page. */
export const loadVirtual = () =>
  import("@tanstack/virtual-core").then(
    (loaded) => void (virtual = loaded),
    (error) => console.warn("TanStack Virtual did not load, so the page draws every card:", error),
  );

/** What stands in the list from top to bottom: the cards, and the heading of each group that shows one. */
export interface Row {
  key: string;
  todo?: WorkedTodo;
  /** Which card of its group this is, from 1, and how many the group has. */
  place: number;
  of: number;
}

export const rowsOf = (groups: CardGroup[]): Row[] =>
  groups.flatMap(({ key, todos }) => [
    // The first group's heading is only for screen readers, and takes no room.
    ...(key === "open" ? [] : [{ key: headingId(key), place: 0, of: todos.length }]),
    ...todos.map((todo, index) => ({ key: todo.id, todo, place: index + 1, of: todos.length })),
  ]);

/** The rows to draw, with the one that has the focus, so that scrolling never takes the focus away. */
export const withFocused = (near: number[], focused: number) => (focused < 0 || near.includes(focused) ? near : [...near, focused].sort((a, b) => a - b));

/** A first guess for a card that was never drawn, in pixels. Its real height replaces it. */
const guessHeight = ({ todo }: Row) => (todo ? (isPhone() ? 250 : 180) : 50);

/** The space between two cards, in pixels. */
const GAP = 12;

export function createCardList(root: HTMLElement, actions: TodoActions) {
  let list: Virtual.Virtualizer<Window, HTMLElement> | undefined;
  let groups: CardGroup[] = [];
  let rows: Row[] = [];
  let context: DrawContext;
  let placing = false;

  const elementOf = (key: string) => root.querySelector<HTMLElement>(`[data-row="${key}"]`);

  /** Draws the rows near the screen where they belong. While a person scrolls, only new cards are filled in. */
  function place(onlyNew: boolean) {
    if (!list || placing) return;
    placing = true;
    const near = list.getVirtualItems().map(({ index }) => rows[index]!);
    const drawn = new Set(near.map(({ key }) => key));
    drawCards(root, groups.map((group) => ({ ...group, todos: group.todos.filter(({ id }) => drawn.has(id)) })), context, actions, onlyNew);
    root.style.height = `${list.getTotalSize()}px`;
    rows.forEach((row, index) => {
      // A heading is always there, so that a screen reader can jump to it.
      if (row.todo && !drawn.has(row.key)) return;
      const element = elementOf(row.key)!;
      element.style.top = `${list!.measurementsCache[index]!.start - list!.options.scrollMargin}px`;
      element.dataset.index = String(index);
      if (!row.todo) return;
      element.setAttribute("aria-setsize", String(row.of));
      element.setAttribute("aria-posinset", String(row.place));
    });
    placing = false;
    // The components draw themselves right after this, and have their height only then.
    requestAnimationFrame(() => {
      for (const { key } of near) {
        const element = elementOf(key);
        if (element) list?.measureElement(element);
      }
    });
  }

  return {
    draw(shown: CardGroup[], latest: DrawContext) {
      groups = shown;
      rows = rowsOf(shown);
      context = latest;
      root.toggleAttribute("data-virtual", Boolean(virtual));
      if (!virtual) return drawCards(root, groups, context, actions);
      const { Virtualizer, defaultRangeExtractor, observeWindowRect, observeWindowOffset, windowScroll } = virtual;
      const options: Virtual.VirtualizerOptions<Window, HTMLElement> = {
        count: rows.length,
        getScrollElement: () => window,
        observeElementRect: observeWindowRect,
        observeElementOffset: observeWindowOffset,
        // The page scrolls smoothly, and a correction must not be seen.
        scrollToFn: (offset, how, instance) => windowScroll(offset, { ...how, behavior: how.behavior ?? "instant" }, instance),
        getItemKey: (index) => rows[index]!.key,
        estimateSize: (index) => guessHeight(rows[index]!),
        scrollMargin: root.getBoundingClientRect().top + scrollY,
        gap: GAP,
        overscan: 4,
        rangeExtractor: (range) => withFocused(defaultRangeExtractor(range), rows.findIndex(({ key }) => elementOf(key)?.contains(document.activeElement))),
        onChange: () => place(true),
      };
      if (list) list.setOptions(options);
      else list = new Virtualizer(options);
      list._willUpdate();
      place(false);
    },
    /** Hands the place over to another view or a message. */
    leave() {
      list?._didMount()();
      list = undefined;
      root.style.height = "";
      root.removeAttribute("data-virtual");
    },
  };
}
