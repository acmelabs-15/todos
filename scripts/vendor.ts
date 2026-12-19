/**
 * Puts the packages that the page needs into the skill, because an installed
 * skill has none of its own: bun run vendor. Run it after a package's version
 * changes. A test compares the files with what this makes.
 */
const ROOT = new URL("..", import.meta.url).pathname.slice(0, -1);
const FOLDER = `${ROOT}/plugin/skills/todos/assets/page/vendor`;

type Vendored = {
  name: string;
  /** What else goes into its file. Each has a license of its own. */
  brings?: string[];
  /** The file in the skill. */
  file: string;
  /** The parts that the page uses. */
  entry: string;
};

export const PACKAGES: Vendored[] = [
  {
    name: "@tanstack/virtual-core",
    file: `${FOLDER}/virtual-core.js`,
    entry: `export { defaultRangeExtractor, elementScroll, observeElementOffset, observeElementRect, observeWindowOffset, observeWindowRect, Virtualizer, windowScroll } from "@tanstack/virtual-core";`,
  },
  {
    name: "@atlaskit/pragmatic-drag-and-drop",
    brings: ["@babel/runtime", "bind-event-listener", "raf-schd"],
    file: `${FOLDER}/pragmatic-drag-and-drop.js`,
    entry: `export { draggable, dropTargetForElements, monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";`,
  },
];

async function licenseOf(name: string) {
  const folder = `${ROOT}/node_modules/${name}`;
  const { version } = await Bun.file(`${folder}/package.json`).json();
  const plain = Bun.file(`${folder}/LICENSE`);
  const text = await ((await plain.exists()) ? plain : Bun.file(`${folder}/LICENSE.md`)).text();
  const license = text.trim().replaceAll(/^/gmu, " * ").replaceAll(/ +$/gmu, "");
  return { version, license };
}

/** The parts of a package that the page uses, as one file with its licenses. */
export async function vendor({ name, brings = [], entry }: Vendored) {
  const source = `${ROOT}/vendor-entry.ts`;
  const {
    outputs: [output],
  } = await Bun.build({
    entrypoints: [source],
    files: { [source]: entry },
    target: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!output) {
    throw new Error(`${name} was not built`);
  }
  const own = await licenseOf(name);
  const others = await Promise.all(
    brings.map(async (each) => {
      const { version, license } = await licenseOf(each);
      return `/*!\n * It brings ${each} ${version} along.\n *\n${license}\n */\n`;
    }),
  );
  const code = await output.text();
  return `/*!\n * ${name} ${own.version}, made by \`bun run vendor\`. Don't edit it.\n *\n${own.license}\n */\n${others.join("")}${code.replaceAll(/^\/\/ .*\n/gmu, "")}`;
}

if (import.meta.main) {
  for (const each of PACKAGES) {
    await Bun.write(each.file, await vendor(each));
    console.log(`wrote ${each.file}`);
  }
}
