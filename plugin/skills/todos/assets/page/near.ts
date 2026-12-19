/** Waits with what takes long until a person can nearly see it, and lets go of it again. */
import { noted } from "./dom";

type Visit = { arrive: () => void; leave?: () => void };
const visits = new WeakMap<HTMLElement, Visit>();
/** What is up to a window away counts as near, so that it is ready when it is scrolled to. */
const nearby = new IntersectionObserver(
  (entries) => {
    // What the ones that left give back serves the ones that came.
    for (const isNear of [false, true]) {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting === isNear) {
          const { arrive, leave } = noted(visits, target as HTMLElement);
          (isNear ? arrive : leave)?.();
        }
      }
    }
  },
  // The second margin is for what scrolls sideways inside the page.
  { root: document, rootMargin: "100%", scrollMargin: "100%" },
);

/**
 * Says each time when an element comes near what is in sight and when it leaves.
 * Menus and buttons of the design system (0.3.3) take long to make and to draw,
 * and a long list has most of its to-dos out of sight (RES-005).
 */
export function whileNear(element: HTMLElement, visit: Visit) {
  visits.set(element, visit);
  nearby.observe(element);
}

/** Runs once, when an element first comes near. */
export const whenNear = (element: HTMLElement, run: () => void) =>
  whileNear(element, {
    arrive() {
      nearby.unobserve(element);
      run();
    },
  });
