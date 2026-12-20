/** What a list that scrolls with the page needs from TanStack Virtual (DEC-026): the List view and each group's column of the Status view. */
import { observeWindowOffset, observeWindowRect, windowScroll } from "@tanstack/virtual-core";
import type { VirtualizerOptions } from "@tanstack/virtual-core";

type WindowOptions = Pick<
  VirtualizerOptions<Window, HTMLElement>,
  "getScrollElement" | "observeElementRect" | "observeElementOffset" | "scrollToFn"
>;

/** The options that make a virtualizer follow the page's scrolling. */
export const followsWindow: WindowOptions = {
  getScrollElement: () => window,
  observeElementRect: observeWindowRect,
  observeElementOffset: observeWindowOffset,
  // The page scrolls smoothly, and a correction must not be seen.
  scrollToFn: (offset, how, instance) =>
    windowScroll(offset, { ...how, behavior: how.behavior ?? "instant" }, instance),
};

/** What to draw, with the one that has the focus, so that scrolling never takes the focus away. */
export const withFocused = (near: number[], focused: number) =>
  focused < 0 || near.includes(focused) ? near : [...near, focused].toSorted((a, b) => a - b);
