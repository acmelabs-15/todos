/** Finds what is damaged or gone in a page's database, and brings it back from its backup (DEC-058). */
import { LIST_NOTICE } from "./agent-notice";
import { versionsIn, withVersion } from "./backups";
import type { Backup } from "./backups";
import type { Write } from "./change-list";
import { isParts, readDocuments } from "./documents";
import type { Parts } from "./documents";
import type { Entry } from "./list";
import { checkList } from "./list-problems";
import { CallError } from "./saved";
import type { Database } from "./saved";
import { todoOf } from "./todo-rules";

const titleOf = (document: Parts | undefined) => String(document?.title ?? "");

const entriesOf = (document: Parts | undefined) =>
  isParts(document?.history) ? Object.entries(document.history) : [];

/** The actions that only the damaged one has. */
const lostIn = (now: Parts | undefined, version: Parts) => {
  const kept = new Set(entriesOf(version).map(([at]) => at));
  return entriesOf(now)
    .filter(([at]) => !kept.has(at))
    .map(([at, entry]) => ({ at, ...(entry as Omit<Entry, "at">) }));
};

type Restored = { id: string; title: string; asOf: string; lost: Partial<Entry>[] };

/** With IDs, it brings back the version before the one that is there. Without, it repairs what is damaged. */
export function restoreList(
  { documents, backups }: Database,
  ids: string[] = [],
  now = Date.now(),
) {
  if (!backups.length) {
    throw new CallError(
      "no file has a backup. Save the collection backups too. When there is nothing in it, nothing can be restored",
    );
  }
  const held = new Map(documents.map(({ id, data }) => [id, data]));
  const saved = new Map(backups.map((backup) => [backup.id, backup]));
  const problemsOf = (id: string) =>
    checkList(readDocuments([...held].map(([each, data]) => ({ id: each, data }))), now)
      .problems.filter((each) => todoOf(each.id) === id)
      .map(({ problem }) => problem);
  const restored: Restored[] = [];
  const cant: { id: string; title: string; problems: string[] }[] = [];
  const writes: Write[] = [];

  function restore(id: string, isAsked: boolean) {
    const current = held.get(id);
    const isWrong = !current || problemsOf(id).length > 0;
    const versions = versionsIn(saved.get(id)?.data);
    const index = versions.findIndex((version) => {
      if (isAsked && !isWrong && Bun.deepEquals(version, current)) {
        return false;
      }
      held.set(id, version);
      return !problemsOf(id).length;
    });
    const version = versions[index];
    if (!version) {
      if (current) {
        held.set(id, current);
      } else {
        held.delete(id);
      }
      const problems = isWrong ? problemsOf(id) : ["there is no earlier version of it"];
      cant.push({ id, title: titleOf(current), problems });
      return;
    }
    const data = id === "list" ? { ...version, notice: LIST_NOTICE } : version;
    const { version: ifVersion } = documents.find((each) => each.id === id) ?? {};
    writes.push({
      op: "set",
      path: id === "list" ? "meta/list" : `todos/${id}`,
      ...(ifVersion ? { ifVersion } : {}),
      data,
    });
    if (index > 0) {
      // The newest version has to be the one that the list has, or the next restore would bring back another one.
      const { version: ofBackup } = saved.get(id) ?? {};
      let backup: Backup = { versions: {} };
      for (const each of versions.slice(index)) {
        backup = withVersion(backup, each);
      }
      writes.push({
        op: "set",
        path: `backups/${id}`,
        ...(ofBackup ? { ifVersion: ofBackup } : {}),
        data: backup,
      });
    }
    const [asOf = ""] = entriesOf(version)
      .map(([at]) => at)
      .toSorted((a, b) => Date.parse(b) - Date.parse(a));
    restored.push({ id, title: titleOf(version), asOf, lost: lostIn(current, version) });
  }

  if (ids.length) {
    for (const id of ids) {
      restore(id, true);
    }
  } else {
    // What is gone comes first: a to-do that it blocks looks damaged only because of that.
    for (const id of [...saved.keys()].filter((each) => !held.has(each))) {
      restore(id, false);
    }
    const damaged = new Set(
      checkList(readDocuments([...held].map(([id, data]) => ({ id, data }))), now).problems.map(
        ({ id }) => todoOf(id),
      ),
    );
    for (const id of damaged) {
      if (problemsOf(id).length) {
        restore(id, false);
      }
    }
  }
  return { restored, cant, writes };
}
