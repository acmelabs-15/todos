import { fillTemplate } from "./fill-template";
import { HISTORY_ROWS, type List } from "./list";

const PROMPT = await Bun.file(`${import.meta.dir}/../assets/sync-prompt.md`).text();

/**
 * The name and the prompt of the list's sync task. A run can reach every app of
 * the account, so the prompt holds nothing that a person wrote but the name of a
 * time zone, which the checker has compared with the real ones.
 */
export function buildSyncTask({ title, docUrl, pageUrl, timeZone }: List) {
  const links = { docUrl, pageUrl };
  for (const [part, url] of Object.entries(links)) if (!url) throw new Error(`the list has no ${part} yet`);
  return { name: `To-do sync: ${title}`, prompt: fillTemplate(PROMPT, { ...links, timeZone, historyRows: String(HISTORY_ROWS) }) };
}
