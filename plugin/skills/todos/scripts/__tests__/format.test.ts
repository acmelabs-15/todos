import { expect, test } from "bun:test";

import { FORMAT, formatOf } from "../format";

test("a stamp names its format, and one without a format that can be has format 1", () => {
  expect(formatOf({ format: 3, page: "4b77dd5b046b4324" })).toBe(3);
  for (const stamp of [undefined, {}, { format: "2" }, { format: 0 }, { format: 1.5 }]) {
    expect(formatOf(stamp)).toBe(1);
  }
});

test("the page can read it, because it uses nothing of Bun", async () => {
  const source = await Bun.file(new URL("../format.ts", import.meta.url)).text();
  expect(source).not.toMatch(/\bBun\.\w|from "bun"/u);
  expect(FORMAT).toBeGreaterThanOrEqual(1);
});
