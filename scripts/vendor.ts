/**
 * Puts the packages that the page needs into the skill, because an installed
 * skill has none of its own: bun run vendor. Run it after a package's version
 * changes. A test compares the file with what this makes.
 */
const ROOT = new URL("..", import.meta.url).pathname.slice(0, -1);
const PACKAGE = "@tanstack/virtual-core";

export const VENDORED = `${ROOT}/plugin/skills/todo/assets/page/vendor/virtual-core.js`;

/** The parts of TanStack Virtual that `card-list.ts` uses, as one file with its license. */
export async function vendorVirtualCore() {
  const folder = `${ROOT}/node_modules/${PACKAGE}`;
  const { version } = await Bun.file(`${folder}/package.json`).json();
  const license = (await Bun.file(`${folder}/LICENSE`).text()).trim().replaceAll(/^/gm, " * ").replaceAll(/ +$/gm, "");
  const entry = `${ROOT}/virtual-core-entry.ts`;
  const { outputs } = await Bun.build({
    entrypoints: [entry],
    files: { [entry]: `export { defaultRangeExtractor, observeWindowOffset, observeWindowRect, Virtualizer, windowScroll } from "${PACKAGE}";` },
    target: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return `/*!\n * ${PACKAGE} ${version}, made by \`bun run vendor\`. Don't edit it.\n *\n${license}\n */\n${(await outputs[0]!.text()).replaceAll(/^\/\/ .*\n/gm, "")}`;
}

if (import.meta.main) {
  await Bun.write(VENDORED, await vendorVirtualCore());
  console.log(`wrote ${VENDORED}`);
}
