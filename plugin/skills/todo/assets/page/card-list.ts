/**
 * The cards of the List view. TanStack Virtual works out which ones are near the
 * screen and where they stand, and only those are in the page (DEC-026).
 */
import { defaultRangeExtractor, observeWindowOffset, observeWindowRect, Virtualizer, type VirtualizerOptions, windowScroll } from "@tanstack/virtual-core";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { CardGroup } from "./arrange";
import { clearCards, drawCards, headingId } from "./card";
import type { DrawContext, TodoActions } from "./context";
import { isPhone } from "./dom";

/** What stands in the list from top to bottom: the cards, and the heading of each group that shows one. */
export interface Entry {
  key: string;
  todo?: WorkedTodo;
  /** Which card of its group this is, from 1, and how many the group has. */
  place: number;
  of: number;
}

export const entriesOf = (groups: CardGroup[]): Entry[] =>
  groups.flatMap(({ key, todos }) => [
    // The first group's heading is only for screen readers, and takes no room.
    ...(key === "open" ? [] : [{ key: headingId(key), place: 0, of: todos.length }]),
    ...todos.map((todo, index) => ({ key: todo.id, todo, place: index + 1, of: todos.length })),
  ]);

/** What to draw, with the one that has the focus, so that scrolling never takes the focus away. */
export const withFocused = (near: number[], focused: number) => (focused < 0 || near.includes(focused) ? near : [...near, focused].sort((a, b) => a - b));

/** A first guess for a card that was never drawn, in pixels. Its real height replaces it. */
const guessHeight = ({ todo }: Entry) => (todo ? (isPhone() ? 250 : 180) : 50);

/** The space between two cards, in pixels. */
const GAP = 12;

export function createCardList(root: HTMLElement, actions: TodoActions) {
  let virtualizer: Virtualizer<Window, HTMLElement> | undefined;
  let groups: CardGroup[] = [];
  let entries: Entry[] = [];
  let context: DrawContext;
  let placing = false;

  const elementOf = (key: string) => root.querySelector<HTMLElement>(`[data-entry="${key}"]`);

  /** Draws what is near the screen where they belong. While a person scrolls, only new cards are filled in. */
  function place(onlyNew: boolean) {
    if (!virtualizer || placing) return;
    placing = true;
    const near = virtualizer.getVirtualItems().map(({ index }) => entries[index]!);
    const drawn = new Set(near.map(({ key }) => key));
    drawCards(root, groups.map((group) => ({ ...group, todos: group.todos.filter(({ id }) => drawn.has(id)) })), context, actions, onlyNew);
    root.style.height = `${virtualizer.getTotalSize()}px`;
    entries.forEach((entry, index) => {
      // A heading is always there, so that a screen reader can jump to it.
      if (entry.todo && !drawn.has(entry.key)) return;
      const element = elementOf(entry.key)!;
      element.style.top = `${virtualizer!.measurementsCache[index]!.start - virtualizer!.options.scrollMargin}px`;
      element.dataset.index = String(index);
      if (!entry.todo) return;
      element.setAttribute("aria-setsize", String(entry.of));
      element.setAttribute("aria-posinset", String(entry.place));
    });
    // It holds on to every card that it measured. This lets go of the ones that are gone.
    virtualizer.measureElement(null);
    placing = false;
    // The components draw themselves right after this, and have their height only then.
    requestAnimationFrame(() => {
      for (const { key } of near) {
        const element = elementOf(key);
        if (element) virtualizer?.measureElement(element);
      }
    });
  }

  return {
    draw(shown: CardGroup[], latest: DrawContext) {
      groups = shown;
      entries = entriesOf(shown);
      context = latest;
      root.toggleAttribute("data-virtual", true);
      const options: VirtualizerOptions<Window, HTMLElement> = {
        count: entries.length,
        getScrollElement: () => window,
        observeElementRect: observeWindowRect,
        observeElementOffset: observeWindowOffset,
        // The page scrolls smoothly, and a correction must not be seen.
        scrollToFn: (offset, how, instance) => windowScroll(offset, { ...how, behavior: how.behavior ?? "instant" }, instance),
        getItemKey: (index) => entries[index]!.key,
        estimateSize: (index) => guessHeight(entries[index]!),
        scrollMargin: root.getBoundingClientRect().top + scrollY,
        gap: GAP,
        overscan: 4,
        rangeExtractor: (range) => withFocused(defaultRangeExtractor(range), entries.findIndex(({ key }) => elementOf(key)?.contains(document.activeElement))),
        onChange: () => place(true),
      };
      if (virtualizer) virtualizer.setOptions(options);
      else virtualizer = new Virtualizer(options);
      // What a framework would call after each draw: it finds the window and follows its scrolling.
      virtualizer._willUpdate();
      place(false);
    },
    /** Hands the place over to another view or a message. */
    leave() {
      // It gives back what stops it from following the window.
      if (!virtualizer) return;
      virtualizer._didMount()();
      virtualizer = undefined;
      clearCards(root);
      root.style.height = "";
      root.removeAttribute("data-virtual");
    },
  };
}
