import { describe, expect, test } from "bun:test";

import type { Database } from "../saved";
import { isUpToDate, upgradeOf } from "../upgrade";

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

  test("runs the format steps in order from the stored format, then stamps the new one", () => {
    const ran: number[] = [];
    const step = (from: number) => () => {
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
