/** Finds what is damaged or gone in a page's database, and brings it back from its backup (DEC-058). */
import { LIST_NOTICE } from "./agent-notice";
import { versionsIn, withVersion } from "./backups";
import type { Backup } from "./backups";
import type { Write } from "./change-list";
import { isParts, readDocuments } from "./documents";
import type { Parts } from "./documents";
import { factsFor } from "./list";
import type { Entry } from "./list";
import { checkList, isMissingBlocker } from "./list-problems";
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

/** Under each ID, the facts that change back, as [what it says now, what it gets]. */
type Replaced = Record<string, Record<string, [now: unknown, then: unknown]>>;

const isBlank = (value: unknown) => value === undefined || value === "" || value === false;
const isSame = (a: unknown, b: unknown) =>
  Bun.deepEquals(a, b) ||
  [a, b].every((value) => isBlank(value) || (Array.isArray(value) && !value.length));

/** The facts of a to-do or the list under its ID, and of each step under its own. */
const factsIn = (id: string, document: Parts | undefined): [string, Parts][] => [
  [id, document ?? {}],
  ...Object.entries(isParts(document?.steps) ? document.steps : {}).filter(
    (step): step is [string, Parts] => isParts(step[1]),
  ),
];

/** What the damaged one says and its version doesn't, and that no lost action explains: somebody may have meant it. */
function replacedIn(id: string, now: Parts | undefined, version: Parts, lost: Partial<Entry>[]) {
  const replaced: Replaced = {};
  const then = new Map(factsIn(id, version));
  for (const [about, facts] of factsIn(id, now)) {
    const old = then.get(about);
    for (const fact of Object.keys(factsFor(about))) {
      const isExplained = lost.some(({ changed }) => changed?.[about]?.[fact]);
      if (fact in facts && !isExplained && !isSame(facts[fact], old?.[fact])) {
        replaced[about] = { ...replaced[about], [fact]: [facts[fact], old?.[fact] ?? ""] };
      }
    }
  }
  return replaced;
}

type Restored = {
  id: string;
  title: string;
  asOf: string;
  lost: Partial<Entry>[];
  replaced: Replaced;
};

/** With IDs, it brings back the version before the one that is there. Without, it restores what is damaged or gone. */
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
  const allProblems = () =>
    checkList(readDocuments([...held].map(([id, data]) => ({ id, data }))), now).problems;
  const problemsOf = (id: string) =>
    allProblems()
      .filter((each) => todoOf(each.id) === id)
      .map(({ problem }) => problem);
  const currentOf = (id: string) => documents.find((each) => each.id === id)?.data;
  const restored: Restored[] = [];
  const cant: { id: string; title: string; problems: string[] }[] = [];
  const writes: Write[] = [];

  /** Whether the list lost a category or a tag: then to-dos look damaged that are right with its newest version. */
  function hasListLost() {
    const current = held.get("list");
    const [newest] = versionsIn(saved.get("list")?.data);
    if (!current || !newest) {
      return false;
    }
    const { length } = allProblems();
    held.set("list", newest);
    const isBetter = allProblems().length < length;
    held.set("list", current);
    return isBetter;
  }

  function problemsWith(id: string, document: Parts) {
    held.set(id, document);
    return problemsOf(id);
  }

  /**
   * The blockers of the newest version that can't come back, when nothing else is wrong with it.
   * An older one could be without them, and also without all that happened since.
   */
  function missingBlockers(id: string, newest?: Parts) {
    const problems = newest ? problemsWith(id, newest) : [];
    return problems.every(isMissingBlocker) ? problems : [];
  }

  /** Leaves one as it is, and says why. What is gone has its name and its problems from its backup. */
  function giveUp(id: string, isWrong: boolean, current?: Parts, newest?: Parts) {
    if (current) {
      held.set(id, current);
    }
    const problems = isWrong ? problemsOf(id) : ["there is no earlier version of it"];
    cant.push({
      id,
      title: titleOf(current ?? newest),
      problems: current || newest ? problems : ["its backup can't be read"],
    });
    if (!current) {
      held.delete(id);
    }
  }

  function restore(id: string, isAsked: boolean) {
    const current = currentOf(id);
    if (current) {
      held.set(id, current);
    }
    const isWrong = !current || problemsOf(id).length > 0;
    const versions = versionsIn(saved.get(id)?.data);
    const onlyMissing = isAsked ? [] : missingBlockers(id, versions[0]);
    if (onlyMissing.length) {
      cant.push({ id, title: titleOf(versions[0]), problems: onlyMissing });
      if (current && problemsWith(id, current).every(isMissingBlocker)) {
        held.set(id, current);
        return;
      }
    }
    const index = versions.findIndex((version) => {
      if (isAsked && !isWrong && Bun.deepEquals(version, current)) {
        return false;
      }
      return onlyMissing.length > 0 || !problemsWith(id, version).length;
    });
    const version = versions[index];
    if (!version) {
      giveUp(id, isWrong, current, versions[0]);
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
    const lost = lostIn(current, version);
    restored.push({
      id,
      title: titleOf(version),
      asOf,
      lost,
      replaced: replacedIn(id, current, version, lost),
    });
  }

  /** Puts the newest version of each in its place. The ones that have none stay as they are. */
  function putBack(all: string[]) {
    for (const id of all) {
      const [newest] = versionsIn(saved.get(id)?.data);
      if (newest) {
        held.set(id, newest);
      }
    }
  }

  /**
   * What is damaged or gone. A to-do can look damaged only because of another one, such as
   * one that blocks it. So each is judged with the others as they will be.
   */
  function findWrong() {
    const gone = [...saved.keys()].filter((id) => !held.has(id));
    putBack(gone);
    const suspects = hasListLost() ? ["list"] : [];
    putBack(suspects);
    suspects.push(...allProblems().map((each) => todoOf(each.id)));
    putBack(suspects);
    const damaged = [...new Set(suspects)].filter((id) => {
      const current = currentOf(id);
      const newest = held.get(id);
      if (!current || !newest) {
        return false;
      }
      held.set(id, current);
      const isDamaged = problemsOf(id).length > 0 || (id === "list" && hasListLost());
      if (isDamaged) {
        held.set(id, newest);
      }
      return isDamaged;
    });
    return [...gone, ...damaged];
  }

  for (const id of ids.length ? ids : findWrong()) {
    restore(id, ids.length > 0);
  }
  return { restored, cant, writes };
}
