/**
 * A History of any length, in a drawer. TanStack Virtual works out which rows are
 * near, as it does for the List view, and only those are in the page (DEC-026).
 */
import {
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
} from "@tanstack/virtual-core";
import type { VirtualizerOptions } from "@tanstack/virtual-core";

import { h, setAttribute, setText } from "./dom";

/** What one row shows. */
export type Line = { at: string; day: string; change: string; about: string };

export type Rows = {
  /** Whose rows they are, so that the heights of one to-do's rows are not taken for another's. */
  owner: string;
  count: number;
  /** Asked only for a row that is drawn. */
  lineAt: (index: number) => Line;
};

/** A first guess for a row that was never drawn, in pixels. Its real height replaces it. */
const GUESS = 81;

/** The element that scrolls around another one. A drawer has it in its own shadow tree. */
export function scrollerOf(element: Element): HTMLElement | undefined {
  let around: Node | null = element.assignedSlot ?? element.parentNode;
  while (around) {
    if (around instanceof HTMLElement && /auto|scroll/u.test(getComputedStyle(around).overflowY)) {
      return around;
    }
    around =
      around instanceof ShadowRoot
        ? around.host
        : ((around instanceof Element ? around.assignedSlot : null) ?? around.parentNode);
  }
  return undefined;
}

function createRow() {
  const day = h("time", { slot: "date" });
  const change = h("acme-heading", { slot: "heading", as: "h3", class: "text-heading-14" });
  const about = h("acme-text", { slot: "description", color: "var(--text-2)" });
  return { element: h("acme-timeline-item", {}, day, change, about), day, change, about };
}
type Row = ReturnType<typeof createRow>;

function fillRow(row: Row, line: Line, index: number, count: number) {
  setAttribute(row.day, "datetime", line.at);
  setText(row.day, line.day);
  setText(row.change, line.change);
  setText(row.about, line.about);
  row.about.hidden = !line.about;
  row.element.dataset.index = String(index);
  setAttribute(row.element, "aria-setsize", String(count));
  setAttribute(row.element, "aria-posinset", String(index + 1));
}

/**
 * Makes a timeline in a box of its own, which is as tall as all of its rows. With
 * `fromTop` it shows the newest rows each time it opens, wherever it was left.
 */
export function createTimeline(box: HTMLElement, fromTop: boolean) {
  const list = h("acme-timeline");
  box.append(list);
  /** They are used again for whatever is near, because the design system keeps a removed one in memory (RES-006). */
  const made: Row[] = [];
  let rows: Rows = {
    owner: "",
    count: 0,
    lineAt: () => ({ at: "", day: "", change: "", about: "" }),
  };
  let virtualizer: Virtualizer<HTMLElement, HTMLElement> | undefined;
  let scroller: HTMLElement | undefined;
  let placing = false;

  /** Nothing has a place in a drawer or a section that is closed. */
  const isShown = () => box.getClientRects().length > 0;

  /** How far the box is from the top of what scrolls around it. */
  const topIn = (around: HTMLElement) =>
    Math.round(
      box.getBoundingClientRect().top - around.getBoundingClientRect().top + around.scrollTop,
    );

  function place() {
    if (!virtualizer || placing) {
      return;
    }
    placing = true;
    const near = virtualizer.getVirtualItems();
    const shown = near.map(({ index }, at) => {
      const row = made[at] ?? createRow();
      made[at] = row;
      fillRow(row, rows.lineAt(index), index, rows.count);
      return row.element;
    });
    for (const [at, element] of shown.entries()) {
      if (list.children[at] !== element) {
        list.append(element);
      }
    }
    for (const { element } of made.slice(shown.length)) {
      element.remove();
    }
    box.style.height = `${virtualizer.getTotalSize()}px`;
    list.style.paddingTop = `${(near[0]?.start ?? 0) - virtualizer.options.scrollMargin}px`;
    virtualizer.measureElement(null);
    placing = false;
    // The rows draw themselves right after this, and have their height only then.
    requestAnimationFrame(() => {
      for (const element of shown.filter(({ isConnected }) => isConnected)) {
        virtualizer?.measureElement(element);
      }
    });
  }

  function update() {
    scroller ??= scrollerOf(box);
    if (!scroller || !isShown()) {
      return;
    }
    const around = scroller;
    if (fromTop && !virtualizer) {
      around.scrollTop = 0;
    }
    const { owner, count } = rows;
    const scrollMargin = topIn(around);
    const options: VirtualizerOptions<HTMLElement, HTMLElement> = {
      count,
      getScrollElement: () => around,
      observeElementRect,
      observeElementOffset,
      scrollToFn: (offset, how, instance) =>
        elementScroll(offset, { ...how, behavior: how.behavior ?? "instant" }, instance),
      // A new row goes to the top, so the others keep their key when it counts from the oldest one.
      getItemKey: (index) => `${owner} ${count - index}`,
      estimateSize: () => GUESS,
      scrollMargin,
      // It scrolls to this when it starts, so a person who opens the section must not be moved.
      initialOffset: () => around.scrollTop,
      overscan: 4,
      onChange: place,
    };
    const reading = virtualizer?.getVirtualItemForOffset(around.scrollTop);
    if (virtualizer) {
      virtualizer.setOptions(options);
    } else {
      virtualizer = new Virtualizer(options);
    }
    virtualizer._willUpdate();
    place();
    // A row that somebody adds at the top must not push away the one that a person reads.
    const now = virtualizer.measurementsCache.find(({ key }) => key === reading?.key);
    if (reading && now && around.scrollTop > scrollMargin && now.index !== reading.index) {
      around.scrollTop += now.start - reading.start;
    }
  }

  /** Starts over the next time it shows. What is closed can change its size and its place and tells nobody, so nothing known about it still holds. */
  function stop() {
    virtualizer?._didMount()();
    virtualizer = undefined;
  }

  // It starts when its drawer or its section opens, stops when that closes, and follows what moves it, such as steps that open above it.
  const follow = new ResizeObserver(() => {
    if (!isShown()) {
      stop();
    } else if (!virtualizer || (scroller && virtualizer.options.scrollMargin !== topIn(scroller))) {
      update();
    }
  });
  follow.observe(box);

  return {
    /** Shows the first rows again when a person is past them. */
    toTop() {
      if (scroller && scroller.scrollTop > topIn(scroller)) {
        box.scrollIntoView();
      }
    },
    draw(latest: Rows) {
      rows = latest;
      if (box.parentElement) {
        follow.observe(box.closest(".detail") ?? box.parentElement);
      }
      update();
    },
  };
}
