import { describe, expect, test } from "bun:test";

import { LIST_NOTICE } from "../agent-notice";
import { byTime, listDocuments, readDocuments, writesFor } from "../documents";
import { fillList } from "../fill-list";
import type { Change, List } from "../list";
import { isTime } from "../list-problems";
import { picnicList, row } from "./fixtures/lists";
import { merge } from "./fixtures/merge";

const NOW = "2030-06-01T09:30:00.000Z";

/** What `db_list` gives back for documents. */
const stored = (documents: ReturnType<typeof listDocuments>) =>
  Object.entries(documents).map(([path, data]) => ({ id: path.split("/")[1]!, data }));
const again = (list: List) => fillList(readDocuments(stored(listDocuments(list, NOW))));

describe("the documents of a list", () => {
  test("are one for the list and one for each to-do, with only the facts that have a value", () => {
    const documents = listDocuments(picnicList(), NOW);
    expect(Object.keys(documents)).toEqual([
      "meta/list",
      "todos/T-001",
      "todos/T-002",
      "todos/T-003",
    ]);
    expect(documents["meta/list"]).toEqual({
      notice: LIST_NOTICE,
      title: "Summer plans",
      timeZone: "America/New_York",
      categories: ["Home", "Garden"],
      tags: ["#quick", "#this-week"],
    });
    expect(documents["todos/T-001"]).toEqual({
      title: "Plan the picnic",
      category: "Home",
      priority: "P1",
      due: "2030-06-01",
      tags: ["#quick", "#this-week"],
      links: [{ text: "Park map", url: "https://example.com/map" }],
      details: "Somewhere with shade.",
      steps: {
        "T-001.1": { text: "Pick a park", done: true, order: 1 },
        "T-001.2": { text: "Invite two friends", done: false, order: 2 },
        "T-001.3": {
          text: "Pack the basket",
          done: false,
          order: 3,
          blockedBy: ["T-001.2", "T-002"],
        },
      },
      history: {
        "2030-05-02T09:30:00Z": [{ id: "T-001.1", change: "Checked" }],
        "2030-05-01T14:00:00Z": [{ id: "T-001", change: "Added" }],
      },
    });
  });

  test("give the list back as it was", () => {
    const list = picnicList();
    list.history = [row(NOW, "", "Tag added: #quick")];
    list.todos[1]!.review = ["T-003"];
    Object.assign(list.todos[2]!, { steps: [], done: true, started: true });
    expect(again(list)).toEqual({ list, problems: [] });
  });

  test("give a to-do with no History its first row", () => {
    const list = picnicList();
    list.todos[1]!.history = [];
    expect(again(list).list.todos[1]!.history).toEqual([row(NOW, "T-002", "Added")]);
  });

  test("keep the rows of one moment together, and come back with the newest first", () => {
    const list = picnicList();
    const rows = [
      row("2030-05-03T08:00:00.500Z", "T-002.1", "Checked"),
      row("2030-05-03T08:00:00.500Z", "T-002", "Priority: P1 → P2"),
      row("2030-05-03T08:00:00Z", "T-002", "Added"),
    ];
    list.todos[1]!.history = rows;
    expect(again(list).list.todos[1]!.history).toEqual(rows);
    expect(byTime(rows.toReversed())[2]!.change).toBe("Added");
  });
});

describe("documents that somebody wrote by hand", () => {
  const read = (data: object) => fillList(readDocuments([{ id: "T-001", data: { ...data } }]));
  test("have their steps in order, and one without a place comes last", () => {
    const steps = {
      "T-001.10": { text: "c", order: 2 },
      "T-001.2": { text: "b" },
      "T-001.1": { text: "d" },
      "T-001.3": { text: "a", order: 1 },
    };
    expect(read({ steps }).list.todos[0]!.steps.map(({ id }) => id)).toEqual([
      "T-001.3",
      "T-001.10",
      "T-001.1",
      "T-001.2",
    ]);
  });
  test("can have one row where a list of rows belongs", () =>
    expect(
      read({ history: { [NOW]: { id: "T-001", change: "Checked" } } }).list.todos[0]!.history,
    ).toEqual([row(NOW, "T-001", "Checked")]));
  test.each([
    [{ steps: "none" }, "steps is not a list"],
    [{ steps: { "T-001.1": "Pick a park" } }, "steps has something that is not a step"],
    [{ history: 7 }, "history is not a list"],
  ])("get a problem for %p, not a crash", (data, problem) =>
    expect(read(data).problems).toEqual([{ id: "T-001", problem }]),
  );
  test("stand in the order of their numbers", () =>
    expect(
      fillList(
        readDocuments(["T-1000", "T-002", "T-101"].map((id) => ({ id, data: {} }))),
      ).list.todos.map(({ id }) => id),
    ).toEqual(["T-002", "T-101", "T-1000"]));
});

describe("a change", () => {
  const { todos } = picnicList();
  const write = (...changes: Change[]) => Object.fromEntries(writesFor(todos, changes, NOW));

  test.each<[Change, object, string]>([
    [
      { id: "T-001.2", fact: "done", value: true },
      { steps: { "T-001.2": { done: true } } },
      "Checked",
    ],
    [
      { id: "T-001.1", fact: "done", value: false },
      { steps: { "T-001.1": { done: false } } },
      "Unchecked",
    ],
    [{ id: "T-001", fact: "started", value: true }, { started: true }, "Started"],
    [{ id: "T-001", fact: "priority", value: "P0" }, { priority: "P0" }, "Priority: P1 → P0"],
    [
      { id: "T-001", fact: "blockedBy", value: "T-002, T-003" },
      { blockedBy: ["T-002", "T-003"] },
      "Blocked by: blank → T-002, T-003",
    ],
    [
      { id: "T-001.3", fact: "blockedBy", value: "" },
      { steps: { "T-001.3": { blockedBy: [] } } },
      "Blocked by: T-001.2, T-002 → blank",
    ],
  ])("is one write with its History row: %p", (change, facts, says) =>
    expect(write(change)).toEqual({
      "T-001": { ...facts, history: { [NOW]: [{ id: change.id, change: says }] } },
    } as never),
  );

  test("of several facts is one write for each to-do, and the steps stand together", () =>
    expect(
      write(
        { id: "T-001.2", fact: "done", value: true },
        { id: "T-001.2", fact: "blockedBy", value: "T-003" },
        { id: "T-001", fact: "priority", value: "P0" },
        { id: "T-002.1", fact: "done", value: true },
      ),
    ).toEqual({
      "T-001": {
        steps: { "T-001.2": { done: true, blockedBy: ["T-003"] } },
        priority: "P0",
        history: {
          [NOW]: [
            { id: "T-001.2", change: "Checked" },
            { id: "T-001.2", change: "Blocked by: blank → T-003" },
            { id: "T-001", change: "Priority: P1 → P0" },
          ],
        },
      },
      "T-002": {
        steps: { "T-002.1": { done: true } },
        history: { [NOW]: [{ id: "T-002.1", change: "Checked" }] },
      },
    }));

  test("that changes nothing, or is about something that is not here, writes nothing", () =>
    expect(
      write(
        { id: "T-001.1", fact: "done", value: true },
        { id: "T-999", fact: "started", value: true },
      ),
    ).toEqual({}));

  test("asks Claude to look at what waits, and History does not count that as a change", () =>
    expect(write({ id: "T-002", fact: "review", value: "T-001, T-003" })).toEqual({
      "T-002": { review: ["T-001", "T-003"] },
    }));

  test("takes away something outside the list, and History keeps its name", () => {
    const order = { text: "The order", url: "" };
    const reply = { text: "A reply", url: "https://example.com" };
    const waiting = [{ ...todos[0]!, externalBlockers: [order, reply] }];
    const value = JSON.stringify([reply]);
    expect(
      writesFor(waiting, [{ id: "T-001", fact: "externalBlockers", value }], NOW).get("T-001"),
    ).toEqual({
      externalBlockers: [reply],
      history: {
        [NOW]: [{ id: "T-001", change: "External blockers: The order, A reply → A reply" }],
      },
    });
  });

  test("takes a suggestion away", () => {
    const suggested = [{ ...todos[0]!, suggestion: "Look again." }];
    expect(
      writesFor(suggested, [{ id: "T-001", fact: "suggestion", value: "" }], NOW).get("T-001"),
    ).toEqual({
      suggestion: "",
      history: { [NOW]: [{ id: "T-001", change: "Suggestion dismissed" }] },
    });
  });
});

const picnic = () => fillList(readDocuments(stored(listDocuments(picnicList(), NOW)))).list;

test("the notice shows writes that the list can read", () => {
  const examples = [...LIST_NOTICE.matchAll(/(?<json>\{.*?\})(?=\. )/gu)].map(({ groups }) =>
    JSON.parse(groups!.json!),
  );
  expect(examples).toHaveLength(2);
  for (const data of examples) {
    expect(fillList(readDocuments([{ id: "T-001", data }])).problems).toEqual([]);
  }
});

describe("the format that an agent reads", async () => {
  const words = await Bun.file(`${import.meta.dir}/../../references/list-format.md`).text();
  const examples = [...words.matchAll(/```json\n(?<json>[\s\S]*?)```/gu)].map(({ groups }) =>
    JSON.parse(groups!.json!),
  );

  test("shows a to-do with every fact that one can have, and it reads right", () => {
    const { list, problems } = fillList(readDocuments([{ id: "T-004", data: examples[0] }]));
    expect(problems).toEqual([]);
    const [todo] = list.todos;
    const { done, ...facts } = todo!;
    const isBlank = (value: unknown) =>
      value === "" || value === false || (Array.isArray(value) && !value.length);
    expect(done).toBe(false);
    expect(Object.entries(facts).filter(([, value]) => isBlank(value))).toEqual([]);
    expect(todo!.steps.map(({ id }) => id)).toEqual(["T-004.1", "T-004.2"]);
  });

  test("shows whole writes that each have their History row under a time", () => {
    const [update, ...writes] = examples.slice(1);
    expect(Object.keys(update)).toEqual(["op", "path", "ifVersion", "data"]);
    expect(writes.length).toBeGreaterThan(2);
    for (const data of [update.data, ...writes]) {
      const { history } = fillList(readDocuments([{ id: "T-004", data }])).list.todos[0]!;
      expect(history.length).toBeGreaterThan(0);
      expect(history.every(({ at, change }) => isTime(at) && change)).toBe(true);
    }
  });

  describe("shows a write for each kind of change", () => {
    /** The rows of the tables under a heading that have a write. */
    const tableOf = (heading: string) =>
      [
        ...words
          .split(/^#+ /mu)
          .find((part) => part.startsWith(heading))!
          .matchAll(/^\| (?<to>[^|]+) \| `(?<json>\{.*\})` \| `?(?<says>[^`|]*)`? \|$/gmu),
      ].map(({ groups }) => ({
        to: groups!.to!,
        data: JSON.parse(groups!.json!) as Record<string, unknown>,
        says: groups!.says!.trim(),
      }));
    const facts = tableOf("One fact of a to-do");
    const steps = tableOf("Its steps");
    const about = tableOf("The list itself");

    const inWords = (value: unknown) =>
      (Array.isArray(value) ? value : [value])
        .filter(Boolean)
        .map((one) => (typeof one === "object" ? (one as { text: string }).text : one))
        .join(", ") || "blank";
    /** A row with an old and a new value has to fit the write beside it. */
    function expectSays(says: string, before: unknown, after: unknown) {
      if (says.includes(" → ")) {
        expect(says.slice(says.indexOf(": ") + 2)).toBe(`${inWords(before)} → ${inWords(after)}`);
      }
    }
    const readsRight = (data: object) =>
      expect(fillList(readDocuments([{ id: "T-004", data: { ...data } }])).problems).toEqual([]);

    test.each(facts)("$to", ({ data, says }) => {
      const [[fact, value], ...others] = Object.entries(data) as [[string, unknown]];
      expect(others).toEqual([]);
      const [todo] = examples;
      expectSays(says, todo[fact], value);
      readsRight(merge(examples[0], data));
    });

    test.each(steps)("$to", ({ data, says }) => {
      const [[id, step]] = Object.entries(
        data.steps as Record<string, Record<string, unknown>>,
      ) as [[string, Record<string, unknown>]];
      const { [id]: old } = examples[0].steps;
      expect(says === "Added").toBe(!old);
      const [fact] = Object.keys(step) as [string];
      expect(step[fact]).not.toEqual(old?.[fact]);
      expectSays(says, old?.[fact], step[fact]);
      readsRight(merge(examples[0], data));
    });

    test("for every fact, also of a step and of the list", () => {
      const namesIn = (parts: object[]) => new Set(parts.flatMap((part) => Object.keys(part)));
      const {
        id: _,
        steps: own,
        history,
        ...todo
      } = fillList(readDocuments([{ id: "T-004", data: examples[0] }])).list.todos[0]!;
      expect(namesIn(facts.map(({ data }) => data))).toEqual(new Set(Object.keys(todo)));
      const { id: __, ...step } = own[0]!;
      expect(history.length).toBeGreaterThan(0);
      expect(namesIn(steps.map(({ data }) => Object.values(data.steps as object)[0]))).toEqual(
        new Set([...Object.keys(step), "order"]),
      );
      const { todos: ___, history: ____, ...list } = picnic();
      expect(namesIn(about.map(({ data }) => data))).toEqual(new Set(Object.keys(list)));
    });
  });

  test("names every fact", () => {
    for (const name of Object.keys(picnic().todos[0]!)) {
      if (!["id", "steps", "history"].includes(name)) {
        expect(words).toContain(`| \`${name}\` |`);
      }
    }
  });
});
