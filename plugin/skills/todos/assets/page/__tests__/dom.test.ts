// @vitest-environment happy-dom
import { expect, test } from "bun:test";

/** A parent with a child for each key, and the children that a change took out and put in again. */
async function parentOf(...keys: string[]) {
  const { h, keyed } = await import("../dom");
  const parent = h("ul");
  const make = (items: string[]) =>
    keyed(
      parent,
      items,
      (item) => item,
      () => h("li"),
    );
  make(keys);
  const moved: string[] = [];
  new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        moved.push((node as HTMLElement).dataset.key ?? "");
      }
    }
  }).observe(parent, { childList: true });
  const keysNow = () => [...parent.children].map((child) => (child as HTMLElement).dataset.key);
  return { make, moved, keysNow };
}

test("keyed moves no child that stays when the first one goes", async () => {
  const { make, moved, keysNow } = await parentOf("a", "b", "c", "d");
  make(["b", "c", "d", "e"]);
  await Promise.resolve();
  expect(keysNow()).toEqual(["b", "c", "d", "e"]);
  // Only the new one goes in. A child that is put in again connects its components again.
  expect(moved).toEqual(["e"]);
});
