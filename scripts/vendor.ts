/**
 * Puts the packages that the page needs into the skill, because an installed
 * skill has none of its own: bun run vendor. Run it after a package's version
 * changes. A test checks the notice at the top of each file, and that the code was not edited.
 */
import { VENDORED } from "../plugin/skills/todos/scripts/build-page";

const ROOT = new URL("..", import.meta.url).pathname.slice(0, -1);
const FOLDER = `${ROOT}/plugin/skills/todos/assets/page/vendor`;

type Vendored = {
  name: string;
  /** What else goes into its file. Each has a license of its own. */
  brings?: string[];
  /** What the page imports, and the parts of it that it uses. */
  from: keyof typeof VENDORED;
  uses: string[];
};

export const PACKAGES: Vendored[] = [
  {
    name: "@tanstack/virtual-core",
    from: "@tanstack/virtual-core",
    uses: [
      "defaultRangeExtractor",
      "elementScroll",
      "observeElementOffset",
      "observeElementRect",
      "observeWindowOffset",
      "observeWindowRect",
      "Virtualizer",
      "windowScroll",
    ],
  },
  {
    name: "@atlaskit/pragmatic-drag-and-drop",
    brings: ["@babel/runtime", "bind-event-listener", "raf-schd"],
    from: "@atlaskit/pragmatic-drag-and-drop/element/adapter",
    uses: ["draggable", "dropTargetForElements"],
  },
];

/** The file of a package in the skill. */
export const fileOf = ({ from }: Vendored) => `${FOLDER}/${VENDORED[from]}`;

/** The Apache License has to go along in full. Its packages have only its short notice. */
const APACHE = {
  file: `${FOLDER}/LICENSE-APACHE-2.0.txt`,
  source: `${ROOT}/node_modules/typescript/LICENSE`,
};

async function licenseOf(name: string) {
  const folder = `${ROOT}/node_modules/${name}`;
  const { version } = await Bun.file(`${folder}/package.json`).json();
  const plain = Bun.file(`${folder}/LICENSE`);
  const text = await ((await plain.exists()) ? plain : Bun.file(`${folder}/LICENSE.md`)).text();
  const license = text.trim().replaceAll(/^/gmu, " * ").replaceAll(/ +$/gmu, "");
  return { version, license };
}

/** The versions and licenses of what is in a package's file. They stand at its top. */
export async function noticeOf({ name, brings = [] }: Vendored) {
  const own = await licenseOf(name);
  const others = await Promise.all(
    brings.map(async (each) => {
      const { version, license } = await licenseOf(each);
      return `/*!\n * It brings ${each} ${version} along.\n *\n${license}\n */\n`;
    }),
  );
  return `/*!\n * ${name} ${own.version}, made by \`bun run vendor\`. Don't edit it.\n *\n${own.license}\n */\n${others.join("")}`;
}

/** Holds the code to what the build made, also where another version of Bun would write it differently. */
export const hashOf = (code: string) => new Bun.CryptoHasher("sha256").update(code).digest("hex");

/** The parts of a package that the page uses, as one file. Another version of Bun writes the same code a little differently. */
async function vendor(each: Vendored) {
  const { name, from, uses } = each;
  const source = `${ROOT}/vendor-entry.ts`;
  const {
    outputs: [output],
  } = await Bun.build({
    entrypoints: [source],
    files: { [source]: `export { ${uses.join(", ")} } from "${from}";` },
    target: "browser",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!output) {
    throw new Error(`${name} was not built`);
  }
  const built = await output.text();
  const code = built.replaceAll(/^\/\/ .*\n/gmu, "");
  return `${await noticeOf(each)}/* The code below has the SHA-256 ${hashOf(code)}. */\n${code}`;
}

if (import.meta.main) {
  for (const each of PACKAGES) {
    await Bun.write(fileOf(each), await vendor(each));
    console.log(`wrote ${fileOf(each)}`);
  }
  await Bun.write(APACHE.file, Bun.file(APACHE.source));
}
