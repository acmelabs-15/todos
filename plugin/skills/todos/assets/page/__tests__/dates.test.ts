import { describe, expect, test } from "bun:test";

import { dueOf } from "../dates";
import type { Due } from "../dates";

describe("a due date in words", () => {
  const today = "2030-06-01";
  test.each([
    ["2030-05-30", "2 days late (Thu, May 30)", "2 days late", "urgent"],
    ["2030-05-31", "1 day late (Fri, May 31)", "1 day late", "urgent"],
    ["2030-06-01", "Today (Sat, Jun 1)", "Due today", "urgent"],
    ["2030-06-02", "Tomorrow (Sun, Jun 2)", "Due tomorrow", "close"],
    ["2030-06-04", "In 3 days (Tue, Jun 4)", "Due in 3 days", "close"],
    ["2030-06-05", "Wed, Jun 5", "Due Wed, Jun 5", "later"],
    ["2031-01-04", "Sat, Jan 4, 2031", "Due Sat, Jan 4, 2031", "later"],
  ])("%s is %p", (due, text, short, level) =>
    expect(dueOf({ due, status: "To do" }, today)).toEqual({ text, short, level } as Due),
  );
  test("is only the date of a to-do that is done, also a late one", () =>
    expect(dueOf({ due: "2030-05-30", status: "Done" }, today)).toEqual({
      text: "Thu, May 30",
      short: "Due Thu, May 30",
      level: "later",
    }));
  test("is nothing without a date", () =>
    expect(dueOf({ due: "", status: "To do" }, today)).toBeUndefined());
});
