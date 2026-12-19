import { describe, expect, test } from "bun:test";
import { nextTick, syncState } from "../skills/todo/assets/page/sync";

const at = (seconds: number) => new Date(Date.UTC(2030, 0, 1, 12, 0, seconds)).toISOString();
const now = (seconds: number) => Date.parse(at(seconds));
const tick = (seconds: number, id = "T-001.1") => ({ id, done: true, at: at(seconds) });

/** The page's state with nothing going on. Each test changes what it is about. */
const quiet = { ticks: [], startedAt: "", syncedAt: at(0), failed: false, canStart: true };

describe("when the page starts a sync run", () => {
  test("it has nothing to do without ticks", () => {
    expect(syncState(quiet, now(60))).toEqual({ name: "synced" });
  });
  test("it waits 20 seconds after the last tick, so that several go together", () => {
    const state = { ...quiet, ticks: [tick(100), tick(110, "T-001.2")] };
    expect(syncState(state, now(111))).toEqual({ name: "waiting", startAt: now(130) });
  });
  test("it shows a run that is under way", () => {
    expect(syncState({ ...quiet, ticks: [tick(100)], startedAt: at(120) }, now(140))).toEqual({
      name: "syncing",
      checkAgainAt: now(120) + 300_000,
    });
  });
  test("a tick made during a run gets a run of its own", () => {
    const during = { ...quiet, ticks: [tick(130)], startedAt: at(120) };
    expect(syncState(during, now(140)).name).toBe("syncing");
    expect(syncState({ ...during, syncedAt: at(145) }, now(146))).toEqual({ name: "waiting", startAt: now(150) });
  });
});

describe("when ticks can't reach the doc by themselves", () => {
  test("a run that could not start leaves them waiting for the person", () => {
    expect(syncState({ ...quiet, ticks: [tick(100)], failed: true }, now(130))).toEqual({ name: "stuck" });
  });
  test("so does a page that may not start runs", () => {
    expect(syncState({ ...quiet, ticks: [tick(100)], canStart: false }, now(130))).toEqual({ name: "stuck" });
  });
  test("so does a run that never finished", () => {
    expect(syncState({ ...quiet, ticks: [tick(100)], startedAt: at(120) }, now(120) + 300_000)).toEqual({ name: "stuck" });
  });
  test("a run that finished without a tick is not started again for it", () => {
    const left = { ...quiet, ticks: [tick(100)], startedAt: at(120), syncedAt: at(140) };
    expect(syncState(left, now(200))).toEqual({ name: "stuck" });
  });
  test("a new tick tries again after a run that never finished", () => {
    const late = 120 + 400;
    expect(syncState({ ...quiet, ticks: [tick(100), tick(late)], startedAt: at(120) }, now(late)).name).toBe("waiting");
  });
});

describe("a click on a checkbox", () => {
  test("becomes a tick", () => {
    expect(nextTick({ id: "T-001.1", done: true, inDoc: false, running: false, now: now(5) })).toEqual(tick(5));
  });
  test("takes its tick away when it is undone before a run", () => {
    expect(nextTick({ id: "T-001.1", done: false, inDoc: false, running: false, now: now(5) })).toBeUndefined();
  });
  test("stays a tick when it is undone during a run, because the run may have used it", () => {
    expect(nextTick({ id: "T-001.1", done: false, inDoc: false, running: true, now: now(5) })).toEqual({
      ...tick(5),
      done: false,
    });
  });
});
