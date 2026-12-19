import { fillTemplate } from "./fill-template";
import type { List } from "./list";
import { isArtifactAddress, isTimeZone } from "./list-problems";

const PROMPT = await Bun.file(`${import.meta.dir}/../assets/sync-prompt.md`).text();

/**
 * The name and the prompt of the list's sync task. A run can reach every app of
 * the account, so the prompt holds nothing that a person wrote but the name of a
 * time zone, which has to be a real one.
 */
export function buildSyncTask({ title, docUrl, pageUrl, timeZone }: List) {
  const links = { docUrl, pageUrl };
  // A line break in one of these would be a line of the prompt.
  for (const [part, url] of Object.entries(links)) {
    if (!isArtifactAddress(url)) {
      throw new Error(`the list's ${part} is not the address of an artifact: ${url || "blank"}`);
    }
  }
  if (!isTimeZone(timeZone)) {
    throw new Error(`the list's time zone does not exist: ${timeZone}`);
  }
  return { name: `To-do sync: ${title}`, prompt: fillTemplate(PROMPT, { ...links, timeZone }) };
}
