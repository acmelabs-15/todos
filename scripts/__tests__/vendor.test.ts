import { expect, test } from "bun:test";

import { VENDORED, vendorVirtualCore } from "../vendor";

test("the skill's copy of TanStack Virtual is the installed version, with its license", async () => {
  const copy = await Bun.file(VENDORED).text();
  expect(copy).toBe(await vendorVirtualCore());
  expect(copy).toContain("MIT License");
});
