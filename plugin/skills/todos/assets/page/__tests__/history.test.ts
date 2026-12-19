import { describe, expect, test } from "bun:test";

import { picnicList, row } from "../../../scripts/__tests__/fixtures/lists";
import { dayOf, search, wholeHistory } from "../history";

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

describe("the search", () => {
  const rows = [
    row("2030-05-14T12:00:00Z", "T-001.2", "Checked"),
    row("2030-05-04T12:00:00Z", "T-001", "Priority: P2 → P0"),
    row("2029-05-14T12:00:00Z", "T-001", "Added"),
  ];
  const names: Record<string, string> = { "T-001.2": "Invite two friends" };
  const shown = {
    rows,
    aboutOf: ({ id }: { id: string }) => names[id] ?? "",
    timeZone: "UTC",
    today: "2030-06-01",
  };
  const found = (query: string) => search(shown, query).map(({ change }) => change);
  test("looks at the day, the change and what it is about", () => {
    expect(found("p0")).toEqual(["Priority: P2 → P0"]);
    expect(found("FRIENDS")).toEqual(["Checked"]);
    expect(found("may 14")).toEqual(["Checked", "Added"]);
    expect(found("may 14 2029")).toEqual(["Added"]);
  });
  test("shows everything without words, and nothing when none fit", () => {
    expect(found("  ")).toHaveLength(3);
    expect(found("soil")).toEqual([]);
  });
});
