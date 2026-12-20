import { describe, expect, test } from "bun:test";

import { $ } from "bun";

import type { Database } from "../saved";
import { isUpToDate, pageFingerprint, upgradeOf } from "../upgrade";

/** A saved list with one to-do, and the stamp when it has one. */
const saved = (stamp?: { format: number; page: string }, version = 4): Database => ({
  documents: [
    { id: "list", data: { title: "Summer plans" }, version: 2 },
    { id: "T-001", data: { title: "Plan the picnic" }, version: 7 },
  ],
  backups: [],
  ...(stamp && { stamp: { id: "stamp", data: stamp, version } }),
});

describe("upgrade", () => {
  test("gives a list without a stamp the new page and its first stamp, and writes nothing else", () => {
    expect(upgradeOf(saved(), "new-page")).toEqual({
      upgrade: "page",
      stamp: { format: 1, page: "new-page" },
      writes: [{ op: "set", path: "meta/stamp", data: { format: 1, page: "new-page" } }],
    });
  });

  test("leaves a list alone whose stamp matches the skill", () => {
    expect(upgradeOf(saved({ format: 1, page: "new-page" }), "new-page")).toEqual({
      upgrade: "none",
    });
  });

  test("republishes only a page that differs, and updates the stamp that is there", () => {
    expect(upgradeOf(saved({ format: 1, page: "old-page" }), "new-page")).toEqual({
      upgrade: "page",
      stamp: { format: 1, page: "new-page" },
      writes: [
        {
          op: "update",
          path: "meta/stamp",
          ifVersion: 4,
          data: { format: 1, page: "new-page" },
        },
      ],
    });
  });

  test("changes nothing in a list whose format is newer than the skill knows", () => {
    expect(upgradeOf(saved({ format: 2, page: "x" }), "new-page")).toEqual({
      upgrade: "skill",
      format: 2,
      known: 1,
    });
  });

  test.each([0, 0.5, -1, "2", null])(
    "counts a stamp with the format %p as no stamp, so that upgrade writes a right one",
    (format) => {
      const damaged = {
        ...saved({ format: 1, page: "new-page" }),
        stamp: { id: "stamp", data: { format, page: "new-page" }, version: 4 },
      };
      expect(upgradeOf(damaged, "new-page")).toEqual({
        upgrade: "page",
        stamp: { format: 1, page: "new-page" },
        writes: [
          { op: "update", path: "meta/stamp", ifVersion: 4, data: { format: 1, page: "new-page" } },
        ],
      });
    },
  );

  test("runs the format steps in order from the stored format, then stamps the new one", () => {
    const ran: number[] = [];
    const step = (from: number) => (database: Database) => {
      expect(database.documents.map(({ id }) => id)).toEqual(["list", "T-001"]);
      ran.push(from);
      return [{ op: "update" as const, path: "todos/T-001", data: { step: from } }];
    };
    const result = upgradeOf(saved({ format: 1, page: "new-page" }), "new-page", {
      format: 3,
      steps: { 1: step(1), 2: step(2) },
    });
    expect(ran).toEqual([1, 2]);
    expect(result).toEqual({
      upgrade: "documents",
      stamp: { format: 3, page: "new-page" },
      writes: [
        { op: "update", path: "todos/T-001", data: { step: 1 } },
        { op: "update", path: "todos/T-001", data: { step: 2 } },
        { op: "update", path: "meta/stamp", ifVersion: 4, data: { format: 3, page: "new-page" } },
      ],
    });
  });
});

describe("a list that is up to date", () => {
  test("has the skill's format and a page with the same fingerprint", () => {
    expect(isUpToDate(saved({ format: 1, page: "new-page" }), "new-page")).toBe(true);
    expect(isUpToDate(saved({ format: 1, page: "old-page" }), "new-page")).toBe(false);
    expect(isUpToDate(saved(), "new-page")).toBe(false);
  });
});

describe("the fingerprint of the page", () => {
  /** A copy of some sources of a page, in a folder of their own. */
  async function sources(files: Record<string, string>) {
    const folder = (await $`mktemp -d`.text()).trim();
    for (const [path, text] of Object.entries(files)) {
      await Bun.write(`${folder}/${path}`, text);
    }
    return folder;
  }

  test("is the same for the same sources, and leaves out their tests", async () => {
    const first = await sources({ "page/a.ts": "a", "page/b.css": "b" });
    const second = await sources({
      "page/b.css": "b",
      "page/a.ts": "a",
      "page/__tests__/a.test.ts": "a test",
    });
    expect(await pageFingerprint([first])).toBe(await pageFingerprint([second]));
  });

  test("changes when a source of the page changes", async () => {
    const first = await sources({ "page/a.ts": "a" });
    const second = await sources({ "page/a.ts": "changed" });
    expect(await pageFingerprint([first])).not.toBe(await pageFingerprint([second]));
  });

  test("of this release is the same each time", async () => {
    expect(await pageFingerprint()).toBe(await pageFingerprint());
  });
});
