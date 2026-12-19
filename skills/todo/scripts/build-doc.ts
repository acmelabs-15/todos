import { HISTORY_COLUMNS, TODO_COLUMNS } from "./doc-tables";
import type { List, Step, Todo } from "./list";

const TEMPLATE = `${import.meta.dir}/../assets/doc-template.md`;

/** Keeps a person's words as words: nothing in them can become formatting or a new cell. */
const plain = (text: string) => text.replace(/[\\`*_[\]<>|~]/g, "\\$&").replace(/\s+/g, " ").trim();

/** Brackets in an address would end the markdown link early. */
const address = (url: string) => url.replaceAll("(", "%28").replaceAll(")", "%29").replaceAll("|", "%7C");

const row = (cells: string[]) => `| ${cells.join(" | ")} |`;

const table = (columns: string[], rows: string[][]) =>
  [row(columns), row(columns.map(() => "---")), ...rows.map(row)].join("\n");

const todoCells = (todo: Todo) => [
  todo.id,
  plain(todo.task),
  plain(todo.category),
  todo.tags.map(plain).join(" "),
  todo.priority,
  todo.status,
  todo.due,
  plain(todo.nextStep),
  todo.links.map((link) => `[${plain(link.text)}](${address(link.url)})`).join(" "),
  todo.steps.length ? `see ${todo.id}` : "",
  plain(todo.notes),
  todo.blockedBy.join(", "),
];

const stepLine = (step: Step) => {
  const blockers = step.blockedBy.length ? ` (blocked by ${step.blockedBy.join(", ")})` : "";
  return `- [${step.done ? "x" : " "}] ${step.id} ${plain(step.text)}${blockers}`;
};

const checklist = (todo: Todo) => [`### ${todo.id}: ${plain(todo.task)}`, "", ...todo.steps.map(stepLine)].join("\n");

const today = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());

/**
 * Fills the doc template. The result is the `create` value of the Claude Docs
 * `batch` call. Until the page and the sync task exist, the doc holds the words
 * PAGE_LINK and SYNC_TASK_ID in their places.
 */
export async function buildDoc(list: List) {
  const parts: Record<string, string> = {
    title: plain(list.title),
    page: list.pageUrl ? `[${plain(list.title)} page](${list.pageUrl})` : "PAGE_LINK",
    syncTask: list.syncTaskId ? `\`${list.syncTaskId}\`` : "SYNC_TASK_ID",
    timeZone: list.timeZone,
    categories: list.categories.map(plain).join(", "),
    tags: list.tags.map(plain).join(" ") || "none yet",
    todos: table(TODO_COLUMNS, list.todos.map(todoCells)),
    details: list.todos.filter((todo) => todo.steps.length).map(checklist).join("\n\n"),
    history: table(HISTORY_COLUMNS, list.history.map((entry) => [entry.date, entry.id, plain(entry.change)])),
  };
  const template = await Bun.file(TEMPLATE).text();
  return {
    name: list.title,
    doc: {
      markdown: template.replace(/\{\{(\w+)\}\}/g, (_, part: string) => parts[part]!),
      blocks: {
        asof: { type: "date", value: today(list.timeZone) },
        me: { type: "mention", user: "me" },
      },
    },
  };
}
