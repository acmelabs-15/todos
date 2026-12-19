import { describe, expect, test } from "bun:test";

import { entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { playBack } from "../../../scripts/history";
import type { Change, Entry, Todo } from "../../../scripts/list";
import { namesOf, workOut } from "../../../scripts/todo-rules";
import { linesOf, textOf } from "../words";

const AT = "2025-05-03T10:00:00Z";
const names = namesOf(picnicList().todos);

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
  return linesOf(moment!, { names, today: "2030-05-03" }).map(textOf);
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
      "In progress → Done",
      "Completed step 1: Order one online",
    ]);
    const finished = picnicList().todos[0]!.steps.map((step) => ({ ...step, done: true }));
    expect(
      told("T-001", [done("T-001.2", false), done("T-001.3", false)], { steps: finished }),
    ).toEqual(["Done → In progress", "Reopened steps 2 and 3"]);
  });

  test("is the status when somebody starts, starts over, or finishes one without steps", () => {
    expect(told("T-002", [{ id: "T-002", fact: "started", value: true }], { steps: [] })).toEqual([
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
      ["Changed the detailsBefore: Somewhere with shade.After: Near water."],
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

  test("says so when an entry names nothing that it can read", () => {
    const [todo] = picnicList().todos;
    const [moment] = playBack({ ...todo!, history: [entry(AT, { "T-001": {} })] });
    expect(linesOf(moment!, { names, today: "2030-05-03" })).toEqual([
      { icon: "gap", pieces: ["This entry doesn’t say what changed"] },
    ]);
  });

  test("keeps links apart when only their order changed", () => {
    const [todo] = picnicList().todos;
    const [bus, map] = ["Bus times", "Park map"].map((text) => ({
      text,
      url: "https://a.example",
    }));
    const links = [map, bus];
    const changed = { "T-001": { links: [[bus, map], links] } } as Entry["changed"];
    const [moment] = playBack({ ...todo!, links, history: [entry(AT, changed)] } as Todo);
    const [line] = linesOf(moment!, { names, today: "2030-05-03" });
    expect(textOf(line!)).toBe("Moved the links: Bus times, Park map → Park map, Bus times");
  });

  test("leads to another to-do, and shows a value as it looks on a card", () => {
    const [todo] = picnicList().todos;
    const pieces = (changed: Entry["changed"]) =>
      linesOf(playBack({ ...todo!, history: [entry(AT, changed)] })[0]!, {
        names,
        today: "2030-05-03",
      });
    expect(pieces({ "T-001.3": { blockedBy: [["T-001.2"], ["T-001.2", "T-002"]] } })).toEqual([
      {
        icon: "blocked",
        pieces: ["Step 3 is blocked by ", { is: "todo", text: "Buy a blanket", id: "T-002" }],
      },
    ]);
    expect(pieces({ "T-001": { tags: [[], ["#quick", "#this-week"]] } })).toEqual([
      {
        icon: "tag",
        pieces: [
          "Added the tags ",
          { is: "tag", text: "quick" },
          " ",
          { is: "tag", text: "this-week" },
        ],
      },
    ]);
    expect(pieces({ "T-001": { priority: ["P2", "P1"] } })).toEqual([
      {
        icon: "priority",
        pieces: [
          "Priority: ",
          { is: "priority", text: "Soon" },
          " → ",
          { is: "priority", text: "Now" },
        ],
      },
    ]);
  });

  test("is Added for something new, and names a new step", () => {
    const [todo] = picnicList().todos;
    const says = (changed: Entry["changed"]) =>
      linesOf(playBack({ ...todo!, history: [entry(AT, changed)] })[0]!, {
        names,
        today: "2030-05-03",
      }).map(textOf);
    expect(says({ "T-001": { title: ["", "Plan the picnic"] } })).toEqual(["Added"]);
    expect(says({ "T-001.3": { text: ["", "Pack the basket"] } })).toEqual([
      "Added step 3: Pack the basket",
    ]);
  });

  test("names what changed about the list itself", () => {
    const { todos: _, ...about } = picnicList();
    const list = { ...about, id: "list", steps: [], tags: ["#quick", "#this-week"] };
    const says = (changed: Record<string, [unknown, unknown]>) => {
      const all = { ...list, history: [entry(AT, { list: changed })] } as unknown as Todo;
      return linesOf(playBack(all)[0]!, { names, today: "2030-05-03" }).map(textOf);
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
    ).toEqual(["Moved the categories: Garden Home → Home Garden"]);
    expect(says({ title: ["Plans", "Summer plans"] })).toEqual(["Title: “Plans” → “Summer plans”"]);
  });
});
