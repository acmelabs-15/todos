/** Serves the page with a stand-in for Claude, to look at it while you work: bun run preview */
import { buildPage, pageDocuments } from "../../skills/todo/scripts/build-page";
import type { List } from "../../skills/todo/scripts/list";

const root = `${import.meta.dir}/../..`;
const cdn = "https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.3";
const installed = `${root}/node_modules/@acmelabs/design-system-browser`;

export function servePage(list: List, port = 0) {
  return Bun.serve({
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname.startsWith("/design-system/")) return new Response(Bun.file(installed + pathname.slice("/design-system".length)));
      if (pathname !== "/") return new Response("not found", { status: 404 });
      const html = (await buildPage(list)).replaceAll(cdn, "/design-system");
      const documents = JSON.stringify(pageDocuments(list)).replaceAll("<", "\\u003c");
      const runtime = `<script>window.__documents=${documents};</script><script>${await Bun.file(`${import.meta.dir}/fake-claude.js`).text()}</script>`;
      return new Response(html.replace("<head>", () => `<head>${runtime}`), { headers: { "content-type": "text/html; charset=utf-8" } });
    },
  });
}

if (import.meta.main) {
  const list = await Bun.file(`${root}/evals/fixtures/todo/spring-projects.json`).json();
  console.log(`The page is at ${servePage({ ...list, docUrl: "https://example.com/doc", syncTaskId: "trig_sample" }, 4173).url}`);
}
