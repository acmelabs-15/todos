/**
 * The files that a person exports. The list is an epic, its to-dos are the tasks and
 * their steps the sub-tasks. The CSV file has the columns of Jira's own export, and
 * the JSON file has all that the list holds (DEC-051).
 */
import type { Entry, Priority, Step } from "../../scripts/list";
import { blockersOf, ownStatus } from "../../scripts/todo-rules";
import type { Status, WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import { formatOf } from "./dates";
import type { About } from "./documents";
import { jiraLinks, jiraText } from "./jira-text";

/** The artifact that the list stands in. The page finds both parts blank where it can't tell. */
export type Address = { id: string; url: string };

/** Where an artifact stands, from any address of it. */
export function addressOf(address: string): Address {
  const id = /[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/u.exec(address)?.[0] ?? "";
  return { id, url: id && `https://claude.ai/artifact/${id}` };
}

export type Export = {
  about: About;
  /** The to-dos that go along, in their order. */
  todos: WorkedTodo[];
  /** Whether that is every to-do of the list. Only then can the JSON file bring the list back (DEC-056). */
  isWhole: boolean;
  address: Address;
  /** When, in UTC. */
  at: string;
};

export const FORMATS = ["csv", "json"] as const;
export type Format = (typeof FORMATS)[number];

// What both files say

/** The epic, as the one whose children all have a larger number. */
const EPIC = 1;

/** Jira connects issues by plain numbers. T-004 is 4000, and its second step 4002. */
export function numberOf(id: string) {
  const [todo = 0, step = 0] = id.slice("T-".length).split(".").map(Number);
  return todo * 1000 + step;
}

/** The key of the epic: the artifact's own ID. */
const epicKey = ({ address }: Export) => address.id || "list";

type Item = { id: string; blockedBy: string[] };
const itemsOf = (todos: WorkedTodo[]): Item[] => todos.flatMap((todo) => [todo, ...todo.steps]);

/** The to-dos that block a selected one, or a step of it, and stay behind because nobody selected them. A file can't name what it doesn't have. */
export const leftBehind = (todos: WorkedTodo[], isSelected: (id: string) => boolean) =>
  new Map(
    todos
      .filter(({ id }) => isSelected(id))
      .map((todo) => [todo.id, [...blockersOf(todo)].filter((id) => !isSelected(id))]),
  );

/** The blockers that go along, for each to-do and step. */
function blockersIn(todos: WorkedTodo[]) {
  const there = new Set(itemsOf(todos).map(({ id }) => id));
  return ({ blockedBy }: Item) => blockedBy.filter((id) => there.has(id));
}

function epicStatus(todos: WorkedTodo[]): Exclude<Status, "Blocked"> {
  const each = new Set(todos.map(ownStatus));
  if (each.size === 1) {
    const [only = "To do"] = each;
    return only;
  }
  return each.size ? "In progress" : "To do";
}

// CSV

/** Jira says these in its own words. It has no Blocked, because its links say that. */
const JIRA_STATUS = { "To do": "To Do", "In progress": "In Progress", Done: "Done" } as const;
const JIRA_PRIORITY: Record<Priority, string> = {
  P0: "Highest",
  P1: "High",
  P2: "Medium",
  P3: "Low",
};

/** A time the way Jira's export writes it, such as 27/Nov/26 12:00 AM. */
function jiraTime(at: Date, timeZone: string) {
  const parts = Object.fromEntries(
    formatOf("en-US", {
      timeZone,
      day: "2-digit",
      month: "short",
      year: "2-digit",
      hour: "numeric",
      minute: "2-digit",
    })
      .formatToParts(at)
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
}

/** One issue, with what it has under the name of each column. A column with several values stands there once for each. */
type Row = Partial<Record<(typeof COLUMNS)[number], string | string[]>>;

/** The columns, by the names that Jira's export gives them. */
const COLUMNS = [
  "Summary",
  "Issue key",
  "Issue id",
  "Issue Type",
  "Status",
  "Priority",
  "Resolution",
  "Created",
  "Updated",
  "Due date",
  "Labels",
  "Components",
  "Description",
  "Inward issue link (Blocks)",
  "Outward issue link (Blocks)",
  "Parent",
  "Parent key",
] as const;

const isFinished = (status: Status) => (status === "Done" ? "Done" : "");

/** When the first and the last thing happened, by the History. It has the newest first. */
function times(history: Entry[], timeZone: string): Row {
  const [last, first] = [history[0], history.at(-1)];
  return last && first
    ? {
        Created: jiraTime(new Date(first.at), timeZone),
        Updated: jiraTime(new Date(last.at), timeZone),
      }
    : {};
}

function rowsOf(given: Export): Row[] {
  const { about, todos, address } = given;
  const blockers = blockersIn(todos);
  const links = new Map<string, { inward: string[]; outward: string[] }>(
    itemsOf(todos).map((item) => [
      item.id,
      { inward: blockers(item).map((id) => String(numberOf(id))), outward: [] },
    ]),
  );
  for (const item of itemsOf(todos)) {
    for (const blocker of blockers(item)) {
      links.get(blocker)?.outward.push(String(numberOf(item.id)));
    }
  }
  const linksOf = ({ id }: Item): Row => ({
    "Inward issue link (Blocks)": links.get(id)?.inward ?? [],
    "Outward issue link (Blocks)": links.get(id)?.outward ?? [],
  });
  const status = epicStatus(todos);
  const epic: Row = {
    Summary: about.title,
    "Issue key": epicKey(given),
    "Issue id": String(EPIC),
    "Issue Type": "Epic",
    Status: JIRA_STATUS[status],
    Resolution: isFinished(status),
    ...times(about.history, about.timeZone),
    Description: address.url ? jiraLinks("List", [{ text: about.title, url: address.url }]) : "",
  };
  const subtask = (todo: WorkedTodo, step: Step): Row => ({
    Summary: step.text,
    "Issue key": step.id,
    "Issue id": String(numberOf(step.id)),
    "Issue Type": "Sub-task",
    Status: JIRA_STATUS[step.done ? "Done" : "To do"],
    Priority: JIRA_PRIORITY[todo.priority],
    Resolution: isFinished(step.done ? "Done" : "To do"),
    ...linksOf(step),
    Parent: String(numberOf(todo.id)),
    "Parent key": todo.id,
  });
  const task = (todo: WorkedTodo): Row => ({
    Summary: todo.title,
    "Issue key": todo.id,
    "Issue id": String(numberOf(todo.id)),
    "Issue Type": "Task",
    Status: JIRA_STATUS[ownStatus(todo)],
    Priority: JIRA_PRIORITY[todo.priority],
    Resolution: isFinished(ownStatus(todo)),
    ...times(todo.history, about.timeZone),
    "Due date": todo.due && jiraTime(new Date(`${todo.due}T00:00:00Z`), "UTC"),
    // A label of Jira's has no # in front.
    Labels: todo.tags.map((tag) => tag.slice(1)),
    Components: todo.category,
    Description: [jiraText(todo.details), jiraLinks("Links", todo.links)]
      .filter(Boolean)
      .join("\n\n"),
    ...linksOf(todo),
    Parent: String(EPIC),
    "Parent key": epicKey(given),
  });
  // Jira reads from the top, so a parent stands before its children.
  return [
    epic,
    ...todos.flatMap((todo) => [task(todo), ...todo.steps.map((step) => subtask(todo, step))]),
  ];
}

const cell = (text: string) => (/[",\r\n]/u.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

export function csvOf(given: Export) {
  const rows = rowsOf(given);
  const valuesOf = (row: Row, name: (typeof COLUMNS)[number]) => [row[name] ?? ""].flat();
  const columns = COLUMNS.map((name) => ({
    name,
    times: Math.max(1, ...rows.map((row) => valuesOf(row, name).length)),
  }));
  const lines = [
    columns.flatMap(({ name, times: many }) => Array.from({ length: many }, () => name)),
    ...rows.map((row) =>
      columns.flatMap(({ name, times: many }) => {
        const values = valuesOf(row, name);
        return Array.from({ length: many }, (_, index) => values[index] ?? "");
      }),
    ),
  ];
  return lines.map((line) => `${line.map(cell).join(",")}\n`).join("");
}

// JSON

function stepStatus({ done, openBlockers }: WorkedStep): Status {
  if (done) {
    return "Done";
  }
  return openBlockers.length ? "Blocked" : "To do";
}

export function jsonOf(given: Export) {
  const { about, todos, isWhole, address, at } = given;
  const blockers = blockersIn(todos);
  const { title, timeZone, categories, tags, history } = about;
  const epic = {
    id: EPIC,
    key: epicKey(given),
    type: "Epic",
    title,
    status: epicStatus(todos),
    url: address.url,
    exported: at,
    isWhole,
    timeZone,
    categories,
    tags,
    history,
    tasks: todos.map((todo) => ({
      id: numberOf(todo.id),
      key: todo.id,
      type: "Task",
      title: todo.title,
      status: todo.status,
      started: todo.started,
      category: todo.category,
      priority: todo.priority,
      due: todo.due,
      tags: todo.tags,
      blockedBy: blockers(todo),
      links: todo.links,
      details: todo.details,
      suggestion: todo.suggestion,
      subtasks: todo.steps.map((step) => ({
        id: numberOf(step.id),
        key: step.id,
        type: "Sub-task",
        title: step.text,
        status: stepStatus(step),
        order: step.order,
        blockedBy: blockers(step),
      })),
      history: todo.history,
    })),
  };
  return `${JSON.stringify(epic, null, 2)}\n`;
}

// The file

/** A name that every computer takes. */
const nameOf = (title: string) =>
  title
    .replaceAll(/[\\/:*?"<>|\p{Cc}]+/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim() || "To-dos";

const WRITE: Record<Format, (given: Export) => string> = { csv: csvOf, json: jsonOf };

export const exportFile = (given: Export, format: Format) => ({
  filename: `${nameOf(given.about.title)}.${format}`,
  data: WRITE[format](given),
});
