import { AGENT_NOTICE, INSTALL_URL } from "./agent-notice";
import { fillTemplate } from "./fill-template";
import { HISTORY_ROWS, type HistoryDocument, type List, type ListDocument } from "./list";

const PAGE = `${import.meta.dir}/../assets/page`;
export const DESIGN_SYSTEM = "https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.3";
/** The package that keeps a long list fast, as one file. Its version is the one in package.json. */
export const VIRTUAL = "https://cdn.jsdelivr.net/npm/@tanstack/virtual-core@3.22.2/+esm";
/** The file that lays out the map. Its name changes with the design system's version. */
const LAYOUT_WORKER = "assets/elk-worker-4d2t87j4.js";

/** The design system elements that the page uses, by the name of their definition. */
const COMPONENTS = [
  "account-tree-icon", "alert", "alert-dialog", "alert-dialog-cancel", "app-bar", "badge", "block-icon", "button", "card", "card-body", "check-icon", "checklist-icon", "chevron-left-icon", "chevron-right-icon", "close-icon",
  "collapsible", "collapsible-content", "collapsible-trigger", "combobox", "context-menu", "dark-mode-icon", "data-list",
  "description-icon", "desktop-windows-icon", "dialog", "drawer", "drawer-close", "empty-state", "event-icon", "filter-list-icon", "flex", "flow-diagram", "flow-node", "h-stack", "heading", "history-icon",
  "icon-button", "icon-tile", "item", "item-content", "item-metadata", "keyboard-arrow-down-icon", "light-mode-icon", "markdown", "menu", "menu-content", "menu-item",
  "menu-section", "menu-separator", "menu-trigger", "open-in-new-icon", "option", "radio", "radio-group", "schedule-icon", "search", "search-icon", "segmented-control", "segmented-control-item", "sidebar",
  "sidebar-content", "show-more", "skeleton", "spinner", "step", "step-trigger", "steps", "swap-vert-icon", "switch", "table", "tag", "text",
  "theme", "theme-switcher", "thumbnail-bar-icon", "timeline", "timeline-item", "toast", "toast-viewport", "toc", "toggle-tip", "tooltip", "v-stack", "view-kanban-icon", "view-list-icon",
];

/** A placeholder in the shape of one to-do: its title, its facts, its step and the button of that step. */
const skeleton = (title: string, facts: string, step: string) => `<div class="todo"><acme-card><acme-card-body><div class="bone">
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

/** The page loads the package from the same place as the design system, because an installed skill has no packages of its own. */
const fromCdn: Bun.BunPlugin = {
  name: "from-cdn",
  setup: (build) => void build.onResolve({ filter: /^@tanstack\/virtual-core$/ }, () => ({ path: VIRTUAL, external: true })),
};

async function buildScript() {
  const { outputs } = await Bun.build({ entrypoints: [`${PAGE}/page.ts`], target: "browser", plugins: [fromCdn] });
  // A closing tag inside the code would end the script element early.
  return (await outputs[0]!.text()).replaceAll("</script", "<\\/script");
}

/** Builds the page as one HTML document. It holds no to-dos: those are in its database. */
export async function buildPage(list: List) {
  const [template, styles, script] = await Promise.all([
    Bun.file(`${PAGE}/page.html`).text(),
    Bun.file(`${PAGE}/page.css`).text(),
    buildScript(),
  ]);
  const parts = {
    notice: AGENT_NOTICE,
    installUrl: INSTALL_URL,
    title: Bun.escapeHTML(list.title),
    docUrl: Bun.escapeHTML(list.docUrl),
    designSystem: DESIGN_SYSTEM,
    layoutWorker: `${DESIGN_SYSTEM}/dist/${LAYOUT_WORKER}`,
    components: COMPONENTS.map((name) => `import "${DESIGN_SYSTEM}/dist/define/${name}.js";`).join("\n"),
    skeletons: SKELETONS,
    styles: styles.trim(),
    script: script.trim(),
  };
  return fillTemplate(template, parts);
}

/** The documents of the page's database, by path. */
export function pageDocuments(list: List, now = new Date().toISOString()): Record<string, object> {
  const { title, timeZone, docUrl, syncTaskId, categories, tags } = list;
  const about: ListDocument = {
    notice: `${AGENT_NOTICE} The doc is the source of truth.`,
    title, timeZone, docUrl, syncTaskId, categories, tags,
    syncedAt: now,
  };
  const history: HistoryDocument = { rows: list.history.slice(0, HISTORY_ROWS), hasOlder: list.history.length > HISTORY_ROWS };
  return { "meta/list": about, "meta/history": history, ...Object.fromEntries(list.todos.map((todo) => [`todos/${todo.id}`, todo])) };
}
