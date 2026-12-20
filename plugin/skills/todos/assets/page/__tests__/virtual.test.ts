import { describe, expect, test } from "bun:test";

import { withFocused } from "../virtual";

describe("the cards that are drawn", () => {
  test("are the ones near the screen", () => {
    expect(withFocused([4, 5, 6], -1)).toEqual([4, 5, 6]);
    expect(withFocused([4, 5, 6], 5)).toEqual([4, 5, 6]);
  });
  test("keep the one with the focus, in the order of the list", () => {
    expect(withFocused([4, 5, 6], 1)).toEqual([1, 4, 5, 6]);
    expect(withFocused([4, 5, 6], 11)).toEqual([4, 5, 6, 11]);
  });
});
