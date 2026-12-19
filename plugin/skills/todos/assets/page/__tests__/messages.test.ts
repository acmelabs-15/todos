import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { noMatches, noticeFor } from "../messages";

describe("the message over the list", () => {
  const todos = workOut(picnicList().todos);
  const quiet = {
    cantRead: false,
    isOld: false,
    hasFailed: false,
    isSaveSlow: false,
    damaged: [],
    isSlow: false,
    todos,
  };
  const notice = (more: Partial<Parameters<typeof noticeFor>[0]> = {}) =>
    noticeFor({ ...quiet, ...more }, () => {});
  test("is none when all is well", () => expect(notice()).toBeUndefined());
  test("says the worst thing first", () => {
    const heading = (more: Parameters<typeof notice>[0]) => notice(more)?.heading;
    expect(heading({ isSlow: true, damaged: ["T-001"], hasFailed: true, cantRead: true })).toBe(
      "This page can't reach its list",
    );
    expect(heading({ damaged: ["T-001"], isSaveSlow: true, hasFailed: true })).toBe(
      "Your last change was not saved",
    );
    expect(heading({ damaged: ["T-001"], isSaveSlow: true })).toBe(
      "Your last change is not saved yet",
    );
    expect(heading({ isSlow: true, damaged: ["T-001"] })).toBe("Part of this list is damaged");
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
