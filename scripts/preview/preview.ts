/** Serves the page with a stand-in for Claude, to look at it while you work: bun run preview */
import { buildPage, DESIGN_SYSTEM, pageDocuments, VIRTUAL } from "../../skills/todo/scripts/build-page";
import type { List } from "../../skills/todo/scripts/list";

const root = `${import.meta.dir}/../..`;
const installed = `${root}/node_modules/@acmelabs/design-system-browser`;

/** What a claude.ai page may load, as far as it matters here: scripts from the CDN, and no downloads by its own code. */
const policy = (origin: string) =>
  `default-src 'none'; script-src 'self' 'unsafe-inline' blob: ${origin}; style-src 'unsafe-inline' ${origin} https://fonts.googleapis.com; font-src ${origin} data: https://fonts.gstatic.com; img-src data: blob:; worker-src 'self' blob:; connect-src 'self'`;

/** TanStack Virtual as one file, the way the CDN gives it. */
async function virtualCore() {
  const { outputs } = await Bun.build({ entrypoints: [Bun.resolveSync("@tanstack/virtual-core", root)], target: "browser", define: { "process.env.NODE_ENV": '"production"' } });
  return new Response(await outputs[0]!.text(), { headers: { "access-control-allow-origin": "*", "content-type": "text/javascript" } });
}

/** Serves the installed design system from an origin of its own, the way the CDN does. SLOW=300 makes each file take 300 ms. */
const serveDesignSystem = () =>
  Bun.serve({
    hostname: "localhost",
    port: 0,
    async fetch(request) {
      await Bun.sleep(Number(Bun.env.SLOW ?? 0));
      if (request.url.endsWith("/virtual-core.js")) return virtualCore();
      return new Response(Bun.file(installed + new URL(request.url).pathname), { headers: { "access-control-allow-origin": "*" } });
    },
  });

async function fakeClaude() {
  const { outputs } = await Bun.build({ entrypoints: [`${import.meta.dir}/fake-claude.ts`], target: "browser", format: "iife" });
  return outputs[0]!.text();
}

export function servePage(list: List, port = 0) {
  const origin = serveDesignSystem().url.origin;
  return Bun.serve({
    hostname: "localhost",
    port,
    async fetch(request) {
      if (new URL(request.url).pathname !== "/") return new Response("not found", { status: 404 });
      const html = (await buildPage(list)).replaceAll(DESIGN_SYSTEM, origin).replaceAll(VIRTUAL, `${origin}/virtual-core.js`);
      const documents = JSON.stringify(pageDocuments(list)).replaceAll("<", "\\u003c");
      const runtime = `<script>var previewDocuments=${documents};</script><script>${await fakeClaude()}</script>`;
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
