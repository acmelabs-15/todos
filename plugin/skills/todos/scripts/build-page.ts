import { AGENT_NOTICE, INSTALL_URL } from "./agent-notice";
import { fillTemplate } from "./fill-template";
import type { List } from "./list";

const PAGE = `${import.meta.dir}/../assets/page`;
export const DESIGN_SYSTEM = "https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.3";
/** The file that lays out the map. Its name changes with the design system's version. */
const LAYOUT_WORKER = "assets/elk-worker-4d2t87j4.js";

/** The design system elements that the page uses, by the name of their definition. */
const COMPONENTS = [
  "account-tree-icon",
  "add-circle-icon",
  "add-icon",
  "alert",
  "alert-dialog",
  "alert-dialog-cancel",
  "app-bar",
  "badge",
  "button",
  "card",
  "card-body",
  "change-circle-icon",
  "check-circle-icon",
  "check-icon",
  "checkbox",
  "checklist-icon",
  "chevron-left-icon",
  "chevron-right-icon",
  "close-icon",
  "collapsible",
  "collapsible-content",
  "collapsible-trigger",
  "combobox",
  "context-menu",
  "dark-mode-icon",
  "data-list",
  "desktop-windows-icon",
  "dialog",
  "dialog-close",
  "drawer",
  "drawer-close",
  "edit-icon",
  "empty-state",
  "empty-state-indicator",
  "event-icon",
  "field",
  "filter-list-icon",
  "flag-icon",
  "flex",
  "flow-diagram",
  "flow-node",
  "folder-icon",
  "group",
  "h-stack",
  "heading",
  "help-icon",
  "history-icon",
  "icon-button",
  "icon-tile",
  "item",
  "item-content",
  "item-metadata",
  "kbd",
  "keyboard-arrow-down-icon",
  "light-mode-icon",
  "lightbulb-icon",
  "link-icon",
  "list",
  "lock-icon",
  "lock-open-icon",
  "markdown",
  "menu",
  "menu-content",
  "menu-item",
  "menu-section",
  "menu-separator",
  "menu-trigger",
  "notes-icon",
  "open-in-new-icon",
  "option",
  "radio",
  "radio-button-unchecked-icon",
  "radio-group",
  "remove-icon",
  "schedule-icon",
  "search",
  "search-icon",
  "segmented-control",
  "segmented-control-item",
  "select",
  "sell-icon",
  "show",
  "show-more",
  "sidebar",
  "sidebar-content",
  "skeleton",
  "stacks-icon",
  "step",
  "step-trigger",
  "steps",
  "subdirectory-arrow-right-icon",
  "swap-vert-icon",
  "switch",
  "sync-icon",
  "table",
  "tag",
  "text",
  "theme",
  "theme-switcher",
  "timeline",
  "timeline-item",
  "toast",
  "toast-viewport",
  "toc",
  "tooltip",
  "undo-icon",
  "unfold-less-icon",
  "v-stack",
  "view-quilt-icon",
  "warning-icon",
];

/** A placeholder in the shape of one to-do: its title, its facts, its step and the button of that step. */
const skeleton = (
  title: string,
  facts: string,
  step: string,
) => `<div class="todo"><acme-card><acme-card-body><div class="bone">
          <acme-skeleton width="${title}" height="1.25rem"></acme-skeleton>
          <acme-skeleton width="${facts}" height="1rem"></acme-skeleton>
          <acme-skeleton width="${step}" height="1rem"></acme-skeleton>
          <acme-skeleton width="8rem" height="2rem"></acme-skeleton>
        </div></acme-card-body></acme-card></div>`;

const SKELETONS = [
  skeleton("45%", "30%", "38%"),
  skeleton("38%", "42%", "50%"),
  skeleton("52%", "26%", "34%"),
  skeleton("34%", "36%", "44%"),
].join("\n        ");

/** An installed skill has no packages, so it brings the ones that the page uses (`bun run vendor`), each as a file in `vendor`. */
export const VENDORED = {
  "@tanstack/markdown/parser": "markdown-parser.js",
  "@tanstack/virtual-core": "virtual-core.js",
  "@atlaskit/pragmatic-drag-and-drop/element/adapter": "pragmatic-drag-and-drop.js",
};
export const vendored: Bun.BunPlugin = {
  name: "vendored",
  setup: (build) => {
    for (const [name, file] of Object.entries(VENDORED)) {
      build.onResolve({ filter: new RegExp(`^${name}$`, "u") }, () => ({
        path: Bun.resolveSync(`./vendor/${file}`, PAGE),
      }));
    }
  },
};

async function buildScript() {
  const {
    outputs: [output],
  } = await Bun.build({
    entrypoints: [`${PAGE}/page.ts`],
    target: "browser",
    plugins: [vendored],
    minify: true,
  });
  if (!output) {
    throw new Error("the page's script was not built");
  }
  const script = await output.text();
  // A closing tag inside the code would end the script element early.
  return script.replaceAll("</script", "<\\/script");
}

/** Builds the page as one HTML document. It holds no to-dos: those are in its database. */
export async function buildPage({ title }: Pick<List, "title">) {
  const [template, styles, script] = await Promise.all([
    Bun.file(`${PAGE}/page.html`).text(),
    Bun.file(`${PAGE}/page.css`).text(),
    buildScript(),
  ]);
  const parts = {
    notice: AGENT_NOTICE,
    installUrl: INSTALL_URL,
    title: Bun.escapeHTML(title),
    designSystem: DESIGN_SYSTEM,
    layoutWorker: `${DESIGN_SYSTEM}/dist/${LAYOUT_WORKER}`,
    components: COMPONENTS.map((name) => `import "${DESIGN_SYSTEM}/dist/define/${name}.js";`).join(
      "\n",
    ),
    skeletons: SKELETONS,
    styles: styles.trim(),
    script: script.trim(),
  };
  return fillTemplate(template, parts);
}
