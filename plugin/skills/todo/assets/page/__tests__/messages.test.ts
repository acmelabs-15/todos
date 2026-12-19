import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { readList } from "../documents";
import { noMatches, moment, noticeFor, syncLook } from "../messages";
import type { SyncNews } from "../messages";

const now = new Date("2030-06-01T12:00:00");
const list = readList({ syncTaskId: "trig_123", syncedAt: "2030-06-01T09:30:00" });
const news: SyncNews = {
  state: { name: "synced" },
  list,
  changes: 0,
  isSaving: false,
  saveFailed: false,
  isStarting: false,
};

test("a time says the day only when it is another one", () => {
  expect(moment("2030-06-01T09:30:00", now)).toBe("Today at 9:30 AM");
  expect(moment("2030-05-30T21:05:00", now)).toBe("May 30 at 9:05 PM");
});

describe("the sync state", () => {
  const look = (more: Partial<SyncNews>) => syncLook({ ...news, ...more }, now);
  test("says when the list was synced, and how much waits", () => {
    expect(look({})).toMatchObject({
      text: "Synced",
      facts: [
        ["Last synced", "Today at 9:30 AM"],
        ["To sync", ""],
      ],
    });
    expect(look({ changes: 1, state: { name: "waiting", wakeAt: 0 } })).toMatchObject({
      text: "1 to sync",
      action: "Sync now",
    });
    expect(look({ changes: 1 }).facts[1]).toEqual(["To sync", "1 change"]);
  });
  test("offers to try a failed sync again, when the list has a task for it", () => {
    expect(look({ changes: 2, state: { name: "stuck" } })).toMatchObject({
      text: "Sync failed",
      kind: "error",
      action: "Resync",
    });
    expect(
      look({ changes: 2, state: { name: "stuck" }, list: readList({}) }).action,
    ).toBeUndefined();
  });
  test("puts a change that was not saved first", () => {
    expect(look({ saveFailed: true, isSaving: true, state: { name: "stuck" } }).text).toBe(
      "Not saved",
    );
    expect(look({ isSaving: true, state: { name: "waiting", wakeAt: 0 } }).text).toBe("Saving");
    expect(look({ isStarting: true, state: { name: "stuck" } }).text).toBe("Syncing");
  });
});

describe("the message over the list", () => {
  const todos = workOut(picnicList().todos);
  const quiet = { cantRead: false, saveFailed: false, damaged: [], isSlow: false, todos };
  const notice = (more: Partial<Parameters<typeof noticeFor>[0]> = {}) =>
    noticeFor({ ...quiet, ...more }, () => {});
  test("is none when all is well", () => expect(notice()).toBeUndefined());
  test("says the worst thing first", () => {
    const heading = (more: Parameters<typeof notice>[0]) => notice(more)?.heading;
    expect(heading({ isSlow: true, damaged: ["T-001"], saveFailed: true, cantRead: true })).toBe(
      "This page can't reach its list",
    );
    expect(heading({ isSlow: true, damaged: ["T-001"], saveFailed: true })).toBe(
      "Your last change was not saved",
    );
    expect(heading({ isSlow: true, damaged: ["T-001"] })).toBe("Part of this page is damaged");
    expect(heading({ isSlow: true })).toBe("This is taking longer than usual");
  });
  test("names what Claude has a suggestion for, and opens the first", () => {
    const suggested = todos.map((todo, index) => ({
      ...todo,
      suggestion: index < 2 ? "Look again." : "",
    }));
    const opened: string[] = [];
    const both = noticeFor({ ...quiet, todos: suggested }, (id) => {
      opened.push(id);
    });
    expect(both).toMatchObject({
      heading: "Claude has 2 suggestions",
      text: `For ${todos[0]!.title}, ${todos[1]!.title}.`,
    });
    both!.action!.run();
    expect(opened).toEqual(["T-001"]);
    expect(notice({ todos: suggested.slice(1) })?.heading).toBe("Claude has a suggestion");
  });
});

test("an empty result says whether the search or the filters hide every to-do, and its button clears that", () => {
  expect(noMatches(true, false).action).toBe("Clear search");
  expect(noMatches(false, true)).toMatchObject({
    icon: "acme-filter-list-icon",
    action: "Clear filters",
  });
  expect(noMatches(true, true).action).toBe("Clear search and filters");
});
