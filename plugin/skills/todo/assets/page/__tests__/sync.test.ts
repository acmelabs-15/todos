import { describe, expect, test } from "bun:test";

import { isSeen, nextChange, syncState } from "../sync";

const at = (seconds: number) => new Date(Date.UTC(2030, 0, 1, 12, 0, seconds)).toISOString();
const now = (seconds: number) => Date.parse(at(seconds));
const change = (seconds: number, id = "T-001.1") =>
  ({ id, fact: "done", value: true, at: at(seconds) }) as const;

/** The page's state with nothing going on. Each test changes what it is about. */
const quiet = {
  changes: [],
  startedAt: "",
  syncedAt: at(0),
  failedAt: "",
  failed: false,
  canStart: true,
  madeHere: true,
};

describe("when the page starts a sync run", () => {
  test("it has nothing to do without changes", () => {
    expect(syncState(quiet, now(60))).toEqual({ name: "synced" });
  });
  test("it waits 20 seconds after the last change, so that several go together", () => {
    const state = { ...quiet, changes: [change(100), change(110, "T-001.2")] };
    expect(syncState(state, now(111))).toEqual({ name: "waiting", wakeAt: now(130) });
  });
  test("it leaves the first try to the page that the change was made on, so that two open pages start one run", () => {
    expect(syncState({ ...quiet, changes: [change(100)], madeHere: false }, now(101))).toEqual({
      name: "waiting",
      wakeAt: now(190),
    });
  });
  test("it shows a run that is under way", () => {
    expect(syncState({ ...quiet, changes: [change(100)], startedAt: at(120) }, now(140))).toEqual({
      name: "syncing",
      wakeAt: now(120) + 300_000,
    });
  });
  test("a change made during a run gets a run of its own", () => {
    const during = { ...quiet, changes: [change(130)], startedAt: at(120) };
    expect(syncState(during, now(140)).name).toBe("syncing");
    expect(syncState({ ...during, syncedAt: at(145) }, now(146))).toEqual({
      name: "waiting",
      wakeAt: now(150),
    });
  });
});

describe("when changes can't reach the doc by themselves", () => {
  test("a run that could not start leaves them waiting for the person", () => {
    expect(syncState({ ...quiet, changes: [change(100)], failed: true }, now(130))).toEqual({
      name: "stuck",
    });
  });
  test("so does a page that may not start runs", () => {
    expect(syncState({ ...quiet, changes: [change(100)], canStart: false }, now(130))).toEqual({
      name: "stuck",
    });
  });
  test("so does a run that never finished", () => {
    expect(
      syncState({ ...quiet, changes: [change(100)], startedAt: at(120) }, now(120) + 300_000),
    ).toEqual({ name: "stuck" });
  });
  test("so does a run that says it failed, long before the page would stop waiting for it", () => {
    const run = { ...quiet, changes: [change(100)], startedAt: at(120) };
    expect(syncState({ ...run, failedAt: at(150) }, now(151))).toEqual({ name: "stuck" });
    expect(syncState({ ...run, failedAt: at(90) }, now(151)).name).toBe("syncing");
  });
  test("a run that finished without a change is not started again for it", () => {
    const left = { ...quiet, changes: [change(100)], startedAt: at(120), syncedAt: at(140) };
    expect(syncState(left, now(200))).toEqual({ name: "stuck" });
  });
  test("a new change tries again after a run that never finished", () => {
    const late = 120 + 400;
    expect(
      syncState({ ...quiet, changes: [change(100), change(late)], startedAt: at(120) }, now(late))
        .name,
    ).toBe("waiting");
  });
});

test("a run has seen every change that is older than it", () => {
  expect(isSeen(change(100), at(120))).toBe(true);
  expect(isSeen(change(130), at(120))).toBe(false);
  expect(isSeen(change(100), "")).toBe(false);
  expect(isSeen(undefined, at(120))).toBe(false);
});

describe("a click on a checkbox", () => {
  test("becomes a change", () => {
    expect(
      nextChange({
        change: { id: "T-001.1", fact: "done", value: true },
        inDoc: false,
        seen: false,
        now: now(5),
      }),
    ).toEqual(change(5));
  });
  test("takes its change away when it is undone before a run", () => {
    expect(
      nextChange({
        change: { id: "T-001.1", fact: "done", value: false },
        inDoc: false,
        seen: false,
        now: now(5),
      }),
    ).toBeUndefined();
  });
  test("stays a change once a run has seen it, because that run may have checked the step in the doc", () => {
    expect(
      nextChange({
        change: { id: "T-001.1", fact: "done", value: false },
        inDoc: false,
        seen: true,
        now: now(5),
      }),
    ).toEqual({
      ...change(5),
      value: false,
    });
  });
});

test.each(["not a time", "2040-01-01T00:00:00.000Z"])(
  "a change made at %p starts no run by itself, so that it cannot start them without end",
  (time) => {
    const changes = [{ id: "T-001.1", fact: "done", value: true, at: time } as const];
    expect(
      syncState(
        {
          changes,
          startedAt: "",
          syncedAt: "",
          failedAt: "",
          failed: false,
          canStart: true,
          madeHere: true,
        },
        Date.parse("2030-06-01T12:00:00Z"),
      ),
    ).toEqual({ name: "stuck" });
  },
);
