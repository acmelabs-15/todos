/** Finds what is damaged or gone in a page's database, and brings it back from its backup (DEC-058). */
import { LIST_NOTICE } from "./agent-notice";
import { versionsIn, withVersion } from "./backups";
import type { Backup } from "./backups";
import type { Write } from "./change-list";
import { isParts, readDocuments } from "./documents";
import type { Parts } from "./documents";
import { factsFor } from "./list";
import type { Entry } from "./list";
import { checkEachAlone, checkList } from "./list-problems";
import type { Problem } from "./list-problems";
import { CallError } from "./saved";
import type { Database } from "./saved";
import { todoOf } from "./todo-rules";

const titleOf = (document: Parts | undefined) => String(document?.title ?? "");

const entriesOf = (document: Parts | undefined) =>
  isParts(document?.history) ? Object.entries(document.history) : [];

/** The actions that go away with this version: of what is there now, and of the newer versions. */
const lostIn = (newer: (Parts | undefined)[], version: Parts) => {
  const kept = new Set(entriesOf(version).map(([at]) => at));
  const lost = new Map(newer.flatMap(entriesOf).filter(([at]) => !kept.has(at)));
  return [...lost].map(([at, entry]) => ({ at, ...(entry as Omit<Entry, "at">) }));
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

const sayProblem = ({ id, problem }: Problem) => `${id} ${problem}`;

/** What comes back of one, and what goes away with it. */
function restoredFrom(id: string, versions: Parts[], index: number, current?: Parts): Restored {
  const version = versions[index] ?? {};
  const lost = lostIn([current, ...versions.slice(0, index)], version);
  const [asOf = ""] = entriesOf(version)
    .map(([at]) => at)
    .toSorted((a, b) => Date.parse(b) - Date.parse(a));
  const replaced = replacedIn(id, current, version, lost);
  return { id, title: titleOf(version), asOf, lost, replaced };
}

/** The writes for one that comes back as the first of these versions. */
function writesFor(
  id: string,
  versions: [Parts, ...Parts[]],
  isOlder: boolean,
  { documents, backups }: Database,
): Write[] {
  const versionNumber = (all: Database["documents"]) => {
    const version = all.find((each) => each.id === id)?.version;
    return version ? { ifVersion: version } : {};
  };
  const [version] = versions;
  const write: Write = {
    op: "set",
    path: id === "list" ? "meta/list" : `todos/${id}`,
    ...versionNumber(documents),
    data: id === "list" ? { ...version, notice: LIST_NOTICE } : version,
  };
  if (!isOlder) {
    return [write];
  }
  // The newest version has to be the one that the list has, or the next restore would bring back another one.
  let backup: Backup = { versions: {} };
  for (const each of versions) {
    backup = withVersion(backup, each);
  }
  return [write, { op: "set", path: `backups/${id}`, ...versionNumber(backups), data: backup }];
}

/**
 * Brings back what is damaged or gone, each in its newest version that is right by itself.
 * With IDs, it brings back the version before the one that is there.
 *
 * What is wrong only between two of them, such as a blocker that is gone, never costs a to-do
 * its newest version: an older one can be without that blocker, and also without all that
 * happened since. It is named in `cant`.
 */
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
  const current = new Map(documents.map(({ id, data }) => [id, data]));
  const saved = new Map(backups.map(({ id, data }) => [id, versionsIn(data)]));
  /** The list as it will be. */
  const held = new Map(current);
  /** What comes back, with the place of its version among the saved ones. */
  const chosen = new Map<string, number>();

  const versionsOf = (id: string) => saved.get(id) ?? [];
  const problemsNow = () =>
    checkList(readDocuments([...held].map(([id, data]) => ({ id, data }))), now).problems;
  const problemsAlone = (id: string, data: Parts) =>
    checkEachAlone(readDocuments([{ id, data }]), now)
      .filter((each) => todoOf(each.id) === id)
      .map(({ problem }) => problem);
  const isRight = (id: string, data?: Parts) => data && !problemsAlone(id, data).length;

  /** Takes the newest version that is right by itself, and that isn't this one. */
  function takeNewest(id: string, except?: Parts) {
    const index = versionsOf(id).findIndex(
      (version) => isRight(id, version) && !Bun.deepEquals(version, except),
    );
    const version = versionsOf(id)[index];
    if (version) {
      held.set(id, version);
      chosen.set(id, index);
    }
  }

  /** Takes the newest version when the list has fewer problems with it, and no action on a to-do goes away. */
  function takeIfBetter(id: string, problems: number) {
    const data = held.get(id);
    const newest = versionsOf(id).find((version) => isRight(id, version));
    if (!data || !newest || chosen.has(id) || Bun.deepEquals(newest, data)) {
      return false;
    }
    if (id !== "list" && lostIn([data], newest).length) {
      return false;
    }
    takeNewest(id);
    if (problemsNow().length < problems) {
      return true;
    }
    chosen.delete(id);
    held.set(id, data);
    return false;
  }

  /** What is wrong between them can come from one that somebody changed without an entry, or from a list that lost a category. */
  function settle() {
    let isBetter: boolean;
    do {
      const problems = problemsNow();
      const named = problems.flatMap(({ id, problem }) => [
        todoOf(id),
        ...(problem.match(/\bT-\d{3,}/gu) ?? []),
      ]);
      isBetter =
        problems.length > 0 &&
        [...new Set(["list", ...named])].some((id) => takeIfBetter(id, problems.length));
    } while (isBetter);
  }

  const asked = new Set(ids);
  const known = new Set(ids.length ? problemsNow().map(sayProblem) : []);
  if (ids.length) {
    for (const id of asked) {
      takeNewest(id, isRight(id, current.get(id)) ? current.get(id) : undefined);
    }
  } else {
    for (const id of new Set([...saved.keys(), ...current.keys()])) {
      if (!isRight(id, current.get(id))) {
        takeNewest(id);
      }
    }
    settle();
  }

  /** Why one that should come back didn't. */
  function reasonsOf(id: string) {
    const [newest] = versionsOf(id);
    if (current.has(id)) {
      return ["there is no earlier version of it"];
    }
    if (newest) {
      return problemsAlone(id, newest);
    }
    return [saved.has(id) ? "its backup can't be read" : "it has no backup"];
  }

  const cant = new Map<string, string[]>();
  for (const id of ids.length ? asked : saved.keys()) {
    if (!chosen.has(id) && (ids.length || !current.has(id))) {
      cant.set(id, reasonsOf(id));
    }
  }
  for (const each of problemsNow()) {
    const id = todoOf(each.id);
    if (asked.has(id) || !known.has(sayProblem(each))) {
      cant.set(id, [...(cant.get(id) ?? []), each.problem]);
    }
  }

  const restored = [...chosen].map(([id, index]) =>
    restoredFrom(id, versionsOf(id), index, current.get(id)),
  );
  const writes = [...chosen].flatMap(([id, index]) =>
    writesFor(id, versionsOf(id).slice(index) as [Parts, ...Parts[]], index > 0, {
      documents,
      backups,
    }),
  );
  return {
    restored,
    cant: [...cant].map(([id, problems]) => ({
      id,
      title: titleOf(current.get(id) ?? versionsOf(id)[0]),
      problems,
    })),
    writes,
  };
}
