/** Finds records that have fallen behind the code or each other (DEC-010): bun run check:records */
import { $ } from "bun";

export type Records = {
  spec: string;
  plan: string;
  /** The task blocks, todo.md. */
  tasks: string;
  /** The title of each decision and each piece of research, by ID. */
  titles: Map<string, string>;
  /** The files that say how things are now, by name: the guides, the skill, the spec, and the decisions that still hold. */
  guides: Map<string, string>;
  /** Every file of the repository, from its root. */
  files: Set<string>;
  /** The names of the scripts in package.json. */
  commands: Set<string>;
  /** The decisions that belong to no spec, which the spec and its plan leave out. */
  apart: Set<string>;
};

/** Paths in code marks that end in a file name. One with a placeholder or a star in it names no real file. */
const paths = (text: string) =>
  [...text.matchAll(/`[\w.-]+(?:\/[\w.-]+)+\.\w+`/gu)].map(([marked]) => marked.slice(1, -1));

export function recordProblems({
  spec,
  plan,
  tasks,
  titles,
  guides,
  files,
  commands,
  apart,
}: Records): string[] {
  // A guide may name a file by the end of its path, such as `__tests__/documents.test.ts`.
  const exists = (path: string) =>
    [...files].some((file) => file === path || file.endsWith(`/${path}`));
  const sources = /^sources: \[(?<ids>.*)\]$/mu.exec(spec)?.groups?.ids?.split(/,\s*/u) ?? [];
  const started = new Set(
    [...plan.matchAll(/^\| (?<number>\d\d) \|.*\| (?:in-progress|resolved) \|/gmu)].map(
      ({ groups }) => groups?.number,
    ),
  );
  const ofSpec = new Map([...titles].filter(([id]) => !apart.has(id)));
  return [
    ...[...apart]
      .filter((id) => !titles.has(id))
      .map((id) => `check-records.ts names ${id} as a decision of no spec, which does not exist`),
    ...[...ofSpec.keys()]
      .filter((id) => !sources.includes(id))
      .map((id) => `spec.md does not list ${id} in its sources`),
    ...sources
      .filter((id) => !titles.has(id))
      .map((id) => `spec.md lists ${id} in its sources, which does not exist`),
    ...[...ofSpec]
      .filter(([id]) => id.startsWith("DEC"))
      .map(([id, title]) => `- ${id}: ${title}`)
      .filter((line) => !plan.split("\n").includes(line))
      .map((line) => `plan.md has no line “${line}”`),
    ...tasks
      .split(/^## Task /mu)
      .slice(1)
      .filter((block) => started.has(block.slice(0, 2)))
      .flatMap((block) =>
        paths(block)
          .filter((path) => !exists(path))
          .map((path) => `todo.md, task ${block.slice(0, 2)}, names ${path}, which does not exist`),
      ),
    ...[...guides].flatMap(([name, text]) => [
      ...paths(text)
        .filter((path) => !exists(path))
        .map((path) => `${name} names ${path}, which does not exist`),
      ...[...text.matchAll(/\bbun run [\w:-]+/gu)]
        .map(([call]) => call.slice("bun run ".length))
        .filter((command) => !commands.has(command))
        .map((command) => `${name} names bun run ${command}, which package.json does not have`),
    ]),
  ];
}

const SPEC = "specs/SPEC-001-todos-skill";
/** Decisions about how people work on the repository, which no spec builds. */
const APART = new Set(["DEC-063", "DEC-069"]);
const GUIDES = [
  "README.md",
  "AGENTS.md",
  "GLOSSARY.md",
  ".changeset/README.md",
  "plugin/skills/todos/SKILL.md",
  "plugin/skills/todos/references/list-format.md",
  `${SPEC}/spec.md`,
];

async function readRecords(root: string): Promise<Records> {
  const read = (path: string) => Bun.file(`${root}/${path}`).text();
  // Only what git keeps, or would keep. The catalog in .cache has files of its own that nobody else gets to see.
  const kept = await $`git ls-files --cached --others --exclude-standard`.cwd(root).text();
  const files = kept.trim().split("\n");
  const records = await Promise.all(
    files
      .filter((path) => /^docs\/(?:decisions|research)\//u.test(path))
      .toSorted()
      .map(async (path) => {
        const text = await read(path);
        const { id = path, title = "" } =
          /^# (?<id>\w+-\d+): (?<title>.*)$/mu.exec(text)?.groups ?? {};
        return { id, title, text };
      }),
  );
  // A decision that another one replaced tells what was, so it can name what is gone. Research can name files of other packages.
  const decisions = records.filter(
    ({ id, text }) => id.startsWith("DEC") && !/^status: superseded/mu.test(text),
  );
  const { scripts } = JSON.parse(await read("package.json")) as { scripts: object };
  return {
    spec: await read(`${SPEC}/spec.md`),
    plan: await read(`${SPEC}/tasks/plan.md`),
    tasks: await read(`${SPEC}/tasks/todo.md`),
    titles: new Map(records.map(({ id, title }) => [id, title])),
    guides: new Map([
      ...(await Promise.all(GUIDES.map(async (name) => [name, await read(name)] as const))),
      ...decisions.map(({ id, text }) => [id, text] as const),
    ]),
    files: new Set(files),
    commands: new Set(Object.keys(scripts)),
    apart: APART,
  };
}

if (import.meta.main) {
  const problems = recordProblems(await readRecords(`${import.meta.dir}/..`));
  for (const problem of problems) {
    console.error(problem);
  }
  console.log(
    problems.length
      ? `${problems.length} records have fallen behind`
      : "the records match the code",
  );
  process.exitCode = problems.length ? 1 : 0;
}
