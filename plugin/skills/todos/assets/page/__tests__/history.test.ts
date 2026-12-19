import { describe, expect, test } from "bun:test";

import { picnicList, row } from "../../../scripts/__tests__/fixtures/lists";
import { dayOf, wholeHistory } from "../history";

describe("the day of a row", () => {
  test("is the one in the list's time zone", () => {
    expect(dayOf("2030-06-01T03:00:00Z", "America/New_York", "2030-06-02")).toBe("May 31");
    expect(dayOf("2030-06-01T03:00:00Z", "Asia/Tokyo", "2030-06-02")).toBe("Jun 1");
  });
  test("has its year when it is another one", () =>
    expect(dayOf("2029-12-31T12:00:00Z", "UTC", "2030-06-02")).toBe("Dec 31, 2029"));
});

test("the whole history is every to-do's and the list's own, newest first", () => {
  const { todos } = picnicList();
  const own = [row("2030-05-01T20:00:00Z", "", "Tag added: #quick")];
  expect(wholeHistory(todos, own).map(({ id, change }) => `${id} ${change}`)).toEqual([
    "T-001.1 Checked",
    " Tag added: #quick",
    "T-001 Added",
    "T-002 Added",
    "T-003 Added",
  ]);
});
