import { describe, expect, test } from "bun:test";

import { entry, picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { readDocuments, writesFor } from "../../../scripts/documents";
import type { Change, Entry, List, Todo } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { mayRevert, reversalOf, revertedBy } from "../revert";

const day = (number: number) => `2030-05-${String(number).padStart(2, "0")}T10:00:00Z`;

/** The picnic list after these actions, each with its own day, as the page would hold it. */
function after(...actions: { changes: Change[]; reverts?: string }[]): List {
  const list = picnicList();
  for (const [index, { changes, reverts }] of actions.entries()) {
    const at = day(index + 3);
    const writes = writesFor(list.todos, changes, { at, by: "person", reverts });
    list.todos = workOut(list.todos, changes).map((todo) => {
      const data = writes.get(todo.id) as { history?: Record<string, Entry> } | undefined;
      const added = Object.entries(data?.history ?? {}).map(([, made]) => ({
        ...entry(at, {}),
        ...made,
        at,
      }));
      return { ...todo, history: [...added, ...todo.history] };
    });
  }
  return list;
}
const done = (id: string, value = true): Change => ({ id, fact: "done", value });
const priority = (value: Todo["priority"]): Change => ({ id: "T-001", fact: "priority", value });
const reversal = (list: List, id: string, at: string) =>
  reversalOf({ ...list, todos: workOut(list.todos) }, id, at);
const stays = (list: List, id: string, at: string) =>
  reversal(list, id, at).stays.map((stay) => `${stay.id} ${stay.fact}: ${stay.why}`);

describe("reverting an action", () => {
  test("gives every fact that it changed the value from before", () => {
    const list = after({ changes: [done("T-001.2"), priority("P0")] });
    expect(reversal(list, "T-001", day(3))).toEqual({
      changes: [done("T-001.2", false), priority("P1")],
      stays: [],
    });
  });

  test("takes the other to-dos with it that the same action changed, and no others", () => {
    const list = after(
      { changes: [done("T-002.1")] },
      { changes: [done("T-002.1", false), done("T-001.1", false)] },
    );
    expect(reversal(list, "T-002", day(4)).changes).toEqual([done("T-002.1"), done("T-001.1")]);
    // From the other one, only what it did there goes back.
    expect(reversal(list, "T-001", day(4)).changes).toEqual([done("T-001.1")]);
  });

  test("leaves a fact alone that changed again later, also when it has the same value again", () => {
    const list = after(
      { changes: [priority("P0"), done("T-001.2")] },
      { changes: [priority("P3")] },
      { changes: [priority("P0")] },
    );
    expect(reversal(list, "T-001", day(3)).changes).toEqual([done("T-001.2", false)]);
    expect(stays(list, "T-001", day(3))).toEqual(["T-001 priority: changed later"]);
  });

  test("leaves a fact alone that somebody changed without an entry", () => {
    const list = after({ changes: [priority("P0")] });
    list.todos[0]!.priority = "P2";
    expect(stays(list, "T-001", day(3))).toEqual(["T-001 priority: changed later"]);
    const wrong = after({ changes: [priority("P0")] }, { changes: [priority("P3")] });
    wrong.todos[0]!.history[0]!.changed["T-001"]!.priority = ["P2", "P3"];
    expect(stays(wrong, "T-001", day(4))).toEqual(["T-001 priority: unsure"]);
  });

  test("does not complete what is blocked now", () => {
    const list = after(
      { changes: [done("T-002.1")] },
      { changes: [done("T-003.1")] },
      { changes: [done("T-003.1", false)] },
      { changes: [done("T-002.1", false)] },
    );
    expect(reversal(list, "T-003", day(5))).toEqual({
      changes: [],
      stays: [{ id: "T-003.1", fact: "done", why: "blocked" }],
    });
  });

  test("completes a step again that only another step of the same action blocked", () => {
    const list = after(
      { changes: [done("T-002.1")] },
      { changes: [done("T-001.2"), done("T-001.3")] },
      { changes: [done("T-001.2", false), done("T-001.3", false)] },
    );
    expect(reversal(list, "T-001", day(5)).changes).toEqual([done("T-001.2"), done("T-001.3")]);
  });

  test("does not close a circle of blockers", () => {
    const blockers = (id: string, value: string[]): Change => ({ id, fact: "blockedBy", value });
    const list = after(
      { changes: [blockers("T-003", [])] },
      { changes: [blockers("T-002", ["T-003"])] },
    );
    expect(stays(list, "T-003", day(3))).toEqual(["T-003 blockedBy: circle"]);
  });

  test("does not bring back a category or a tag that the list no longer has", () => {
    const list = after({
      changes: [
        { id: "T-001", fact: "category", value: "Garden" },
        { id: "T-001", fact: "tags", value: [] },
      ],
    });
    list.categories = ["Garden"];
    list.tags = ["#quick"];
    expect(stays(list, "T-001", day(3))).toEqual(["T-001 category: gone", "T-001 tags: gone"]);
  });

  test("can't take back that something was added, so it is not offered", () => {
    const list = after({ changes: [priority("P0")] });
    const [todo] = list.todos as [Todo];
    expect(todo.history.map(({ at }) => mayRevert(todo, at))).toEqual([true, true, false]);
    expect(reversal(list, "T-001", todo.history.at(-1)!.at).changes).toEqual([]);
  });

  test("is offered only while something of it can still go back", () => {
    const [todo] = after({ changes: [priority("P0")] }, { changes: [priority("P3")] }).todos as [
      Todo,
    ];
    expect([mayRevert(todo, day(4)), mayRevert(todo, day(3))]).toEqual([true, false]);
  });
});

describe("an entry that was reverted", () => {
  test("names the one that did it, until that one is reverted as well", () => {
    const once = after(
      { changes: [priority("P0")] },
      { changes: [priority("P1")], reverts: day(3) },
    );
    expect([...revertedBy(once.todos[0]!)]).toEqual([[day(3), day(4)]]);
    const twice = after(
      { changes: [priority("P0")] },
      { changes: [priority("P1")], reverts: day(3) },
      { changes: [priority("P0")], reverts: day(4) },
    );
    expect([...revertedBy(twice.todos[0]!)]).toEqual([[day(4), day(5)]]);
  });

  test("is named only in the to-dos that have it", () => {
    const list = after(
      { changes: [done("T-002.1")] },
      { changes: [done("T-002.1", false), done("T-001.1", false)], reverts: day(3) },
    );
    expect(list.todos.map(({ history }) => history[0]!.reverts)).toEqual(["", day(3), ""]);
    expect(list.todos[0]!.history[0]!.because).toBe("T-002");
  });
});

test("the documents of a reverted to-do read back as they were", () => {
  const writes = writesFor(picnicList().todos, [priority("P0")], { at: day(3), by: "Claude" });
  const read = readDocuments([{ id: "T-001", data: writes.get("T-001")! }]) as { todos: Todo[] };
  expect(read.todos[0]!.history).toEqual([
    { at: day(3), by: "Claude", changed: { "T-001": { priority: ["P1", "P0"] } } },
  ] as never);
});

describe("what a revert can't do", () => {
  test("says that what the action added stays", () => {
    const list = after({ changes: [priority("P0")] });
    const [picnic] = list.todos;
    picnic!.history[0]!.changed["T-001.3"] = { text: ["", "Pack the basket"] };
    expect(reversal(list, "T-001", day(3)).changes).toEqual([priority("P1")]);
    expect(stays(list, "T-001", day(3))).toEqual(["T-001.3 text: added"]);
  });

  test("leaves out a blocker that would have to wait for the same to-do, also by way of a step", () => {
    const list = after({ changes: [{ id: "T-002", fact: "blockedBy", value: ["T-001"] }] });
    // Until then the blanket was blocked by the tomatoes, which now wait for it.
    list.todos[1]!.history[0]!.changed = { "T-002": { blockedBy: [["T-003.1"], ["T-001"]] } };
    expect(reversal(list, "T-002", day(3)).changes).toEqual([]);
    expect(stays(list, "T-002", day(3))).toEqual(["T-002 blockedBy: circle"]);
  });

  test("leaves a step open that waits for something the list doesn't have", () => {
    const list = after({ changes: [done("T-001.1", false)] });
    list.todos[0]!.steps[0]!.blockedBy = ["T-099"];
    expect(stays(list, "T-001", day(3))).toEqual(["T-001.1 done: blocked"]);
  });

  test("marks only an entry of the same action as reverted", () => {
    const list = after({ changes: [done("T-002.1")] });
    // At the same moment Claude changed the tomatoes, as an action of its own.
    list.todos[2]!.priority = "P1";
    list.todos[2]!.history.unshift(
      entry(day(3), { "T-003": { priority: ["P0", "P1"] } }, { by: "Claude" }),
    );
    list.todos[2]!.started = true;
    const changes: Change[] = [
      done("T-002.1", false),
      { id: "T-003", fact: "started", value: false },
    ];
    const writes = writesFor(list.todos, changes, { at: day(4), by: "person", reverts: day(3) });
    expect(JSON.stringify(writes.get("T-002"))).toContain("reverts");
    expect(JSON.stringify(writes.get("T-003"))).not.toContain("reverts");
  });
});
