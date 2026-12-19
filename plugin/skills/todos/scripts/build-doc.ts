import { AGENT_NOTICE } from "./agent-notice";
import { FACTS, link, OWN_CHECKBOX, plain, quote } from "./doc-format";
import { fillTemplate } from "./fill-template";
import type { HistoryRow, List, Step, Todo } from "./list";

const TEMPLATE = `${import.meta.dir}/../assets/doc-template.md`;

const stepLine = ({ id, text, done, blockedBy }: Step) =>
  `- [${done ? "x" : " "}] ${id} ${plain(text)}${blockedBy.length ? ` (blocked by ${blockedBy.join(", ")})` : ""}`;

function todoSection(todo: Todo) {
  return [
    `### ${todo.id}: ${plain(todo.title)}`,
    "",
    ...FACTS.flatMap(({ name, write }) =>
      [write(todo)]
        .flat()
        .filter(Boolean)
        .map((value) => `- **${name}**: ${value}`),
    ),
    "",
    ...(todo.details.trim() ? [quote(todo.details), ""] : []),
    ...(todo.steps.length
      ? todo.steps
      : [{ id: todo.id, text: OWN_CHECKBOX, done: todo.done, blockedBy: [] }]
    ).map(stepLine),
  ].join("\n");
}

const historyRow = ({ date, id, change }: HistoryRow) => `| ${date} | ${id} | ${plain(change)} |`;

const today = (timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());

/**
 * Fills the doc template. The result is the `create` value of the Claude Docs
 * `batch` call. Until the page and the sync task exist, the doc holds the words
 * PAGE_LINK and SYNC_TASK_ID in their places.
 */
export async function buildDoc(list: List) {
  const parts = {
    notice: AGENT_NOTICE,
    title: plain(list.title),
    page: list.pageUrl ? link({ text: `${list.title} page`, url: list.pageUrl }) : "PAGE_LINK",
    syncTask: list.syncTaskId ? `\`${list.syncTaskId}\`` : "SYNC_TASK_ID",
    timeZone: plain(list.timeZone),
    categories: list.categories.map(plain).join(", "),
    tags: list.tags.map(plain).join(" ") || "none yet",
    todos: list.todos.map(todoSection).join("\n\n"),
    history: [
      "| Date | ID | Change |",
      "| --- | --- | --- |",
      ...list.history.map(historyRow),
    ].join("\n"),
  };
  const template = await Bun.file(TEMPLATE).text();
  return {
    name: list.title,
    doc: {
      markdown: fillTemplate(template, parts),
      blocks: {
        asof: { type: "date", value: today(list.timeZone) },
        me: { type: "mention", user: "me" },
      },
    },
  };
}
