/** Waits with what takes long until a person can nearly see it. */
import { noted } from "./dom";

const runs = new WeakMap<HTMLElement, () => void>();
/** What is up to a window away counts as near, so that it is ready when it is scrolled to. */
const nearby = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        nearby.unobserve(target);
        noted(runs, target as HTMLElement)();
      }
    }
  },
  // The second margin is for what scrolls sideways inside the page.
  { root: document, rootMargin: "100%", scrollMargin: "100%" },
);

/**
 * Runs once, when an element first comes near what is in sight. Menus and buttons of
 * the design system (0.3.3) take long to make and to draw, and a long map has most of
 * its to-dos out of sight (RES-005).
 */
export function whenNear(element: HTMLElement, run: () => void) {
  runs.set(element, run);
  nearby.observe(element);
}
