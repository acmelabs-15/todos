import { describe, expect, test } from "bun:test";

import { categoryId, categoryIn } from "../filters";

describe("the address of a category", () => {
  const names = ["Garden", "Block party", "50% off"];
  test.each(names)("leads back to %s", (name) =>
    expect(categoryIn(encodeURIComponent(categoryId(name)), names)).toBe(name),
  );
  test("is of every category when it names none", () => expect(categoryIn("all", names)).toBe(""));
  test("is nothing when it is something else, or damaged", () => {
    expect(categoryIn("category-Boat", names)).toBeUndefined();
    expect(categoryIn("category-50%-off", names)).toBeUndefined();
    expect(categoryIn("", names)).toBeUndefined();
  });
});
