import { expect, test } from "bun:test";

import { hasVersion, isBackup, KEPT, versionsIn, withVersion } from "../backups";
import type { Backup } from "../backups";

/** A to-do after this many actions. */
const after = (actions: number) => ({
  title: `After ${actions}`,
  history: Object.fromEntries(
    Array.from({ length: actions }, (_, index) => [
      `2030-01-01T00:00:${10 + index}Z`,
      { by: "person" },
    ]),
  ),
});

let backup: Backup = { versions: {} };
for (const actions of [1, 2, 3, 4, 5]) {
  backup = withVersion(backup, after(actions));
}

test("a backup keeps the newest versions, the newest first", () =>
  expect(versionsIn(backup)).toEqual([after(5), after(4), after(3)].slice(0, KEPT)));

test("it knows whether it has a to-do as it is now", () => {
  expect(hasVersion(backup, after(5))).toBe(true);
  expect(hasVersion(backup, after(6))).toBe(false);
  expect(hasVersion(undefined, after(1))).toBe(false);
});

test("a version that was written wrongly is left out", () =>
  expect(versionsIn({ versions: { 0: "gone", 1: [after(1)], 2: [] } })).toEqual([after(1)]));

test("only a backup has versions", () => {
  expect(isBackup({ id: "T-001", data: backup })).toBe(true);
  expect(isBackup({ id: "T-001", data: after(1) })).toBe(false);
});
