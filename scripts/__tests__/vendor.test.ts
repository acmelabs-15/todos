import { expect, test } from "bun:test";

import { PACKAGES, vendor } from "../vendor";

test.each(PACKAGES.map((each) => [each.name, each] as const))(
  "the skill's copy of %s is the installed version, with its licenses",
  async (_, each) => {
    const copy = await Bun.file(each.file).text();
    expect(copy).toBe(await vendor(each));
    expect(copy).toMatch(/MIT License|Apache License/u);
    for (const name of each.brings ?? []) {
      expect(copy).toContain(`It brings ${name} `);
    }
  },
);
