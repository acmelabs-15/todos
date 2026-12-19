import { describe, expect, test } from "bun:test";

import { entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { playBack } from "../../../scripts/history";
import type { Change, Entry, Todo } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { wordsOf } from "../words";

const AT = "2030-05-03T10:00:00Z";
const names = new Map(picnicList().todos.map(({ id, title }) => [id, title]));

/** The words for changes to a to-do of the picnic, with what it is like after them. */
function told(about: string, changes: Change[], first: Partial<Todo> = {}) {
  const before = picnicList().todos.map((todo) =>
    todo.id === about ? { ...todo, ...first } : todo,
  );
  const changed: Entry["changed"] = {};
  for (const { id, fact, value } of changes) {
    const todo = before.find((each) => each.id === about)!;
    const item = (id === about ? todo : todo.steps.find((step) => step.id === id)) as Record<
      string,
      unknown
    >;
    changed[id] = { ...changed[id], [fact]: [item[fact], value] };
  }
  const after = workOut(before, changes).find((todo) => todo.id === about)!;
  const [moment] = playBack({ ...after, history: [entry(AT, changed)] });
  const { head, lines } = wordsOf(moment!, { names, today: "2030-05-03" });
  return [head, ...lines.map(({ words, to }) => (to ? `${words} [${to}]` : words))];
}
const done = (id: string, value = true): Change => ({ id, fact: "done", value });

describe("what an entry says", () => {
  test("is the step that was completed, or opened again", () => {
    expect(told("T-001", [done("T-001.2")])).toEqual(["Completed step 2: Invite two friends"]);
    expect(told("T-001", [done("T-001.1", false)])).toEqual(["Reopened step 1: Pick a park"]);
  });

  test("is the new status first when the action finished the to-do or opened it again", () => {
    expect(told("T-001", [done("T-001.2"), done("T-001.3")])).toEqual([
      "In progress → Done",
      "Completed steps 2 and 3",
    ]);
    expect(told("T-002", [done("T-002.1")])).toEqual([
      "To do → Done",
      "Completed step 1: Order one online",
    ]);
    const finished = picnicList().todos[0]!.steps.map((step) => ({ ...step, done: true }));
    expect(
      told("T-001", [done("T-001.2", false), done("T-001.3", false)], { steps: finished }),
    ).toEqual(["Done → In progress", "Reopened steps 2 and 3"]);
  });

  test("is the status when somebody starts, starts over, or finishes one without steps", () => {
    expect(told("T-002", [{ id: "T-002", fact: "started", value: true }])).toEqual([
      "To do → In progress",
    ]);
    expect(told("T-002", [done("T-002")], { steps: [] })).toEqual(["To do → Done"]);
    expect(
      told("T-001", [done("T-001.1", false), { id: "T-001", fact: "started", value: false }], {
        started: true,
      }),
    ).toEqual(["In progress → To do", "Reopened step 1: Pick a park"]);
  });

  test.each<[Change, string[]]>([
    [{ id: "T-001", fact: "priority", value: "P0" }, ["Priority: Now → Today"]],
    [{ id: "T-001", fact: "due", value: "" }, ["Due: Sat, Jun 1 → none"]],
    [{ id: "T-001", fact: "due", value: "2030-06-04" }, ["Due: Sat, Jun 1 → Tue, Jun 4"]],
    [{ id: "T-001", fact: "category", value: "Garden" }, ["Category: Home → Garden"]],
    [
      { id: "T-001", fact: "title", value: "Plan a picnic" },
      ["Title: “Plan the picnic” → “Plan a picnic”"],
    ],
    [
      { id: "T-001.2", fact: "text", value: "Ask Ana" },
      ["Step 2: “Invite two friends” → “Ask Ana”"],
    ],
    [{ id: "T-001.3", fact: "order", value: 0.5 }, ["Moved a step: Pack the basket"]],
    [
      { id: "T-001", fact: "details", value: "Near water." },
      ["Details changed", "Before: Somewhere with shade.", "After: Near water."],
    ],
    [{ id: "T-001", fact: "tags", value: ["#quick"] }, ["Removed the tag this-week"]],
    [
      {
        id: "T-001",
        fact: "links",
        value: [{ text: "Bus times", url: "https://example.com/bus" }],
      },
      ["Added the link Bus times", "Removed the link Park map"],
    ],
    [{ id: "T-001", fact: "suggestion", value: "Look again." }, ["Suggestion: Look again."]],
    [{ id: "T-001", fact: "blockedBy", value: ["T-003"] }, ["Blocked by Water the tomatoes"]],
    [
      { id: "T-001.3", fact: "blockedBy", value: ["T-001.2"] },
      ["Step 3 is no longer blocked by Buy a blanket"],
    ],
  ])("names both values: %p", (change, words) => expect(told("T-001", [change])).toEqual(words));

  test("links to a blocker, under the first line", () =>
    expect(
      told("T-003", [
        { id: "T-003", fact: "priority", value: "P1" },
        { id: "T-003", fact: "blockedBy", value: [] },
      ]),
    ).toEqual(["Priority: Today → Now", "No longer blocked by Buy a blanket [T-002]"]));

  test("is Added for something new, and names a new step", () => {
    const [todo] = picnicList().todos;
    const says = (changed: Entry["changed"]) =>
      wordsOf(playBack({ ...todo!, history: [entry(AT, changed)] })[0]!, {
        names,
        today: "2030-05-03",
      }).head;
    expect(says({ "T-001": { title: ["", "Plan the picnic"] } })).toBe("Added");
    expect(says({ "T-001.3": { text: ["", "Pack the basket"] } })).toBe(
      "Added step 3: Pack the basket",
    );
  });

  test("names what changed about the list itself", () => {
    const { todos: _, ...about } = picnicList();
    const list = { ...about, id: "list", steps: [], tags: ["#quick", "#this-week"] };
    const says = (changed: Record<string, [unknown, unknown]>) => {
      const all = { ...list, history: [entry(AT, { list: changed })] } as unknown as Todo;
      const { head, lines } = wordsOf(playBack(all)[0]!, { names, today: "2030-05-03" });
      return [head, ...lines.map(({ words }) => words)];
    };
    expect(says({ tags: [["#quick"], ["#quick", "#this-week"]] })).toEqual([
      "Added the tag this-week",
    ]);
    expect(
      says({
        categories: [
          ["Garden", "Home"],
          ["Home", "Garden"],
        ],
      }),
    ).toEqual(["Categories: Garden, Home → Home, Garden"]);
    expect(says({ title: ["Plans", "Summer plans"] })).toEqual(["Title: “Plans” → “Summer plans”"]);
  });
});
