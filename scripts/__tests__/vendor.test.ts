import { expect, test } from "bun:test";

import { fileOf, hashOf, noticeOf, PACKAGES } from "../vendor";

test.each(PACKAGES.map((each) => [each.name, each] as const))(
  "the skill's copy of %s has the installed version, its licenses and the parts that the page uses",
  async (_, each) => {
    const notice = await noticeOf(each);
    expect(notice).toMatch(/MIT License|Apache License/u);
    const copy = await Bun.file(fileOf(each)).text();
    expect(copy).toStartWith(notice);
    const { hash = "", code = "" } =
      copy.slice(notice.length).match(/^\/\*.*SHA-256 (?<hash>\w+)\. \*\/\n(?<code>.*)$/su)
        ?.groups ?? {};
    expect(hashOf(code)).toBe(hash);
    expect(Object.keys(await import(fileOf(each)))).toEqual(expect.arrayContaining(each.uses));
  },
);
