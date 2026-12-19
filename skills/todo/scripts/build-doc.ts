import type { HistoryRow, List, Step, Todo } from "./list";

const TEMPLATE = `${import.meta.dir}/../assets/doc-template.md`;

/** Keeps a person's words as words: nothing in them can turn into formatting or a new cell. */
const plain = (text: string) => text.replace(/[\\`*_[\]<>|~]/g, "\\$&").replace(/\s+/g, " ").trim();

/** Brackets in an address would end the markdown link early. */
const address = (url: string) => url.replaceAll("(", "%28").replaceAll(")", "%29");

const link = (text: string, url: string) => `[${plain(text)}](${address(url)})`;

const stepLine = ({ id, text, done, blockedBy }: Step) =>
  `- [${done ? "x" : " "}] ${id} ${plain(text)}${blockedBy.length ? ` (blocked by ${blockedBy.join(", ")})` : ""}`;

function todoSection(todo: Todo) {
  const facts = {
    Category: plain(todo.category),
    Priority: todo.priority,
    Due: todo.due,
    Tags: todo.tags.map(plain).join(" "),
    "Waiting on": plain(todo.waitingOn),
    "Blocked by": todo.blockedBy.join(", "),
    Links: todo.links.map(({ text, url }) => link(text, url)).join(" "),
    Notes: plain(todo.notes),
  };
  return [
    `### ${todo.id}: ${plain(todo.title)}`,
    "",
    ...Object.entries(facts).filter(([, value]) => value).map(([name, value]) => `- **${name}**: ${value}`),
    "",
    ...todo.steps.map(stepLine),
  ].join("\n");
}

const historyRow = ({ date, id, change }: HistoryRow) => `| ${date} | ${id} | ${plain(change)} |`;

const today = (timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());

/**
 * Fills the doc template. The result is the `create` value of the Claude Docs
 * `batch` call. Until the page and the sync task exist, the doc holds the words
 * PAGE_LINK and SYNC_TASK_ID in their places.
 */
export async function buildDoc(list: List) {
  const parts: Record<string, string> = {
    title: plain(list.title),
    page: list.pageUrl ? link(`${list.title} page`, list.pageUrl) : "PAGE_LINK",
    syncTask: list.syncTaskId ? `\`${list.syncTaskId}\`` : "SYNC_TASK_ID",
    timeZone: plain(list.timeZone),
    categories: list.categories.map(plain).join(", "),
    tags: list.tags.map(plain).join(" ") || "none yet",
    todos: list.todos.map(todoSection).join("\n\n"),
    history: ["| Date | ID | Change |", "| --- | --- | --- |", ...list.history.map(historyRow)].join("\n"),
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
