import { describe, expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import type { List } from "../../../scripts/list";
import { workOut } from "../../../scripts/todo-rules";
import { exportFile, leftBehind, numberOf } from "../export-file";
import type { Export } from "../export-file";

const ID = "0a1b2c3d-0000-4000-8000-000000000000";

function exported(list: List, selected = list.todos.map(({ id }) => id)): Export {
  const { todos, ...about } = list;
  return {
    about,
    todos: workOut(todos).filter(({ id }) => selected.includes(id)),
    isWhole: selected.length === list.todos.length,
    address: { id: ID, url: `https://example.com/${ID}` },
    at: "2030-05-01T12:00:00Z",
  };
}

/** Reads a CSV file back. A column that stands there several times has a list. */
function readCsv(text: string) {
  const [names = [], ...rows] = [
    ...text.matchAll(/(?:(?:"(?:[^"]|"")*"|[^",\n]*)(?:,|(?=\n)))+\n/gu),
  ].map(([line]) =>
    [...line.slice(0, -1).matchAll(/(?:^|,)(?:"(?<quoted>(?:[^"]|"")*)"|(?<plain>[^",]*))/gu)].map(
      ({ groups }) => groups?.quoted?.replaceAll('""', '"') ?? groups?.plain ?? "",
    ),
  );
  return rows.map((row) => {
    const found: Record<string, string[]> = {};
    for (const [index, name] of names.entries()) {
      (found[name] ??= []).push(row[index] ?? "");
    }
    return Object.fromEntries(
      Object.entries(found).map(([name, values]) => [name, values.filter(Boolean)]),
    );
  });
}
const csvOf = (given: Export) => readCsv(exportFile(given, "csv").data);
const jsonOf = (given: Export) => JSON.parse(exportFile(given, "json").data);

test("each ID has a number, and no two have the same", () =>
  expect(["T-004", "T-004.2", "T-040", "T-1200.11"].map(numberOf)).toEqual([
    4000, 4002, 40_000, 1_200_011,
  ]));

describe("the CSV file", () => {
  const rows = csvOf(exported(picnicList()));
  const row = (key: string) => rows.find((each) => each["Issue key"]?.[0] === key) ?? {};

  test("has the list as an epic, with its name, the artifact's ID and the way back", () =>
    expect(rows[0]).toMatchObject({
      Summary: ["Summer plans"],
      "Issue key": [ID],
      "Issue id": ["1"],
      "Issue Type": ["Epic"],
      Description: [`*List*\n\n* [Summer plans|https://example.com/${ID}]`],
      Parent: [],
    }));
  test("has a to-do as a task of the epic, in Jira's own words", () =>
    expect(row("T-001")).toMatchObject({
      Summary: ["Plan the picnic"],
      "Issue id": ["1000"],
      "Issue Type": ["Task"],
      Status: ["In Progress"],
      Priority: ["High"],
      Created: ["01/May/25 10:00 AM"],
      "Due date": ["01/Jun/30 12:00 AM"],
      Labels: ["quick", "this-week"],
      Description: ["Somewhere with shade.\n\n*Links*\n\n* [Park map|https://example.com/map]"],
      Parent: ["1"],
      "Parent key": [ID],
    }));
  test("has a step as a sub-task of its to-do", () =>
    expect(row("T-001.1")).toMatchObject({
      Summary: ["Pick a park"],
      "Issue Type": ["Sub-task"],
      Status: ["Done"],
      Resolution: ["Done"],
      Parent: ["1000"],
      "Parent key": ["T-001"],
    }));
  test("names a blocker on both sides, by its number", () => {
    expect(row("T-001.3")["Inward issue link (Blocks)"]).toEqual(["1002", "2000"]);
    expect(row("T-001.2")["Outward issue link (Blocks)"]).toContain("1003");
    expect(row("T-002")["Outward issue link (Blocks)"]).toContain("1003");
  });
  test("has a parent before its children", () => {
    const seen = new Set<string>();
    for (const { "Issue id": id = [], Parent: parent = [] } of rows) {
      expect(parent.every((each) => seen.has(each))).toBe(true);
      seen.add(id[0] ?? "");
    }
    expect(seen.size).toBe(rows.length);
  });
  test("keeps commas, quotes and lines of their own in one cell", () => {
    const list = picnicList();
    list.todos[0]!.title = 'Cake, "the good one"';
    list.todos[0]!.details = "One\n\nTwo, three";
    const [, task] = csvOf(exported(list));
    expect(task?.Summary).toEqual(['Cake, "the good one"']);
    expect(task?.Description?.[0]).toStartWith("One\n\nTwo, three");
  });
});

describe("the JSON file", () => {
  const epic = jsonOf(exported(picnicList()));

  test("has the to-dos in the epic, and their steps in them", () => {
    expect(epic).toMatchObject({ id: 1, key: ID, type: "Epic", title: "Summer plans" });
    expect(epic.tasks[0]).toMatchObject({ id: 1000, key: "T-001", type: "Task", priority: "P1" });
    expect(epic.tasks[0].subtasks[2]).toMatchObject({
      id: 1003,
      key: "T-001.3",
      title: "Pack the basket",
      status: "Blocked",
      blockedBy: ["T-001.2", "T-002"],
    });
  });
  test("has everything that the list says about a to-do, also its History", () => {
    const [todo] = picnicList().todos;
    const { title, category, priority, due, tags, links, details, suggestion, history } = todo!;
    const facts = { title, category, priority, due, tags, links, details, suggestion, history };
    expect(epic.tasks[0]).toMatchObject({ ...facts, started: false, status: "Blocked" });
  });
});

describe("to-dos that nobody selected", () => {
  const given = exported(picnicList(), ["T-001"]);

  test("stay out of both files, also as a blocker", () => {
    expect(csvOf(given).map((row) => row["Issue key"]?.[0])).not.toContain("T-002");
    expect(
      csvOf(given).find((row) => row["Issue key"]?.[0] === "T-001.3")?.[
        "Inward issue link (Blocks)"
      ],
    ).toEqual(["1002"]);
    expect(jsonOf(given).tasks[0].subtasks[2].blockedBy).toEqual(["T-001.2"]);
  });
  test("are named when they block one that goes along", () =>
    expect(leftBehind(workOut(picnicList().todos), (id) => id === "T-001")).toEqual(
      new Map([["T-001", ["T-002"]]]),
    ));
});

test.each([
  ["Spring projects (sample)", "Spring projects (sample).csv"],
  ["House / garden: 2030?", "House garden 2030.csv"],
  ["???", "To-dos.csv"],
])("the file of %s is called %s", (title, filename) =>
  expect(exportFile(exported({ ...picnicList(), title }), "csv").filename).toBe(filename),
);
