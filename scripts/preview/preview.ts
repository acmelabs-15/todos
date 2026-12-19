/** Serves the page with a stand-in for Claude, to look at it while you work: bun run preview */
import { buildPage, pageDocuments } from "../../skills/todo/scripts/build-page";
import type { List } from "../../skills/todo/scripts/list";

const root = `${import.meta.dir}/../..`;
const cdn = "https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.3";
const installed = `${root}/node_modules/@acmelabs/design-system-browser`;

/** What a claude.ai page may load, as far as it matters here: scripts from the CDN, and no downloads by its own code. */
const policy = (origin: string) =>
  `default-src 'none'; script-src 'self' 'unsafe-inline' blob: ${origin}; style-src 'unsafe-inline' ${origin} https://fonts.googleapis.com; font-src ${origin} data: https://fonts.gstatic.com; img-src data: blob:; worker-src 'self' blob:; connect-src 'self'`;

/** Serves the installed design system from an origin of its own, the way the CDN does. */
const serveDesignSystem = () =>
  Bun.serve({
    port: 0,
    fetch: (request) => new Response(Bun.file(installed + new URL(request.url).pathname), { headers: { "access-control-allow-origin": "*" } }),
  });

export function servePage(list: List, port = 0) {
  const origin = serveDesignSystem().url.origin;
  return Bun.serve({
    port,
    async fetch(request) {
      if (new URL(request.url).pathname !== "/") return new Response("not found", { status: 404 });
      const html = (await buildPage(list)).replaceAll(cdn, origin);
      const documents = JSON.stringify(pageDocuments(list)).replaceAll("<", "\\u003c");
      const runtime = `<script>window.__documents=${documents};</script><script>${await Bun.file(`${import.meta.dir}/fake-claude.js`).text()}</script>`;
      return new Response(html.replace("<head>", () => `<head>${runtime}`), {
        headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": policy(origin) },
      });
    },
  });
}

if (import.meta.main) {
  const list = await Bun.file(`${root}/evals/fixtures/todo/spring-projects.json`).json();
  console.log(`The page is at ${servePage({ ...list, docUrl: "https://example.com/doc", syncTaskId: "trig_sample" }, 4173).url}`);
}
