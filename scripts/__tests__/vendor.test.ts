import { expect, test } from "bun:test";

import { fileOf, noticeOf, PACKAGES } from "../vendor";

test.each(PACKAGES.map((each) => [each.name, each] as const))(
  "the skill's copy of %s has the installed version, its licenses and the parts that the page uses",
  async (_, each) => {
    const notice = await noticeOf(each);
    expect(notice).toMatch(/MIT License|Apache License/u);
    expect(await Bun.file(fileOf(each)).text()).toStartWith(notice);
    expect(Object.keys(await import(fileOf(each)))).toEqual(expect.arrayContaining(each.uses));
  },
);
