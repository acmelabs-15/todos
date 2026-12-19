/**
 * Puts the packages that the page needs into the skill, because an installed
 * skill has none of its own: bun run vendor. Run it after a package's version
 * changes. A test compares the file with what this makes.
 */
const ROOT = new URL("..", import.meta.url).pathname.slice(0, -1);
const PACKAGE = "@tanstack/virtual-core";

export const VENDORED = `${ROOT}/plugin/skills/todos/assets/page/vendor/virtual-core.js`;

/** The parts of TanStack Virtual that `card-list.ts` and `timeline.ts` use, as one file with its license. */
export async function vendorVirtualCore() {
  const folder = `${ROOT}/node_modules/${PACKAGE}`;
  const { version } = await Bun.file(`${folder}/package.json`).json();
  const licenseText = await Bun.file(`${folder}/LICENSE`).text();
  const license = licenseText.trim().replaceAll(/^/gmu, " * ").replaceAll(/ +$/gmu, "");
  const entry = `${ROOT}/virtual-core-entry.ts`;
  const {
    outputs: [output],
  } = await Bun.build({
    entrypoints: [entry],
    files: {
      [entry]: `export { defaultRangeExtractor, elementScroll, observeElementOffset, observeElementRect, observeWindowOffset, observeWindowRect, Virtualizer, windowScroll } from "${PACKAGE}";`,
    },
    target: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!output) {
    throw new Error(`${PACKAGE} was not built`);
  }
  const code = await output.text();
  return `/*!\n * ${PACKAGE} ${version}, made by \`bun run vendor\`. Don't edit it.\n *\n${license}\n */\n${code.replaceAll(/^\/\/ .*\n/gmu, "")}`;
}

if (import.meta.main) {
  await Bun.write(VENDORED, await vendorVirtualCore());
  console.log(`wrote ${VENDORED}`);
}
