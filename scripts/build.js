import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build, loadEnv } from "vite";
import { algorithms } from "../src/data/algorithms.js";
import {
  resolveSeoEnvironment,
  seoHead,
  robotsTxt,
  sitemapXml,
} from "../src/seo/site.js";

process.env.NODE_ENV = "production";
const seo = resolveSeoEnvironment({
  ...loadEnv("production", process.cwd(), ""),
  ...process.env,
});
await build();
await build({
  build: {
    ssr: "src/entry-server.jsx",
    outDir: ".cache/seo-ssr",
    emptyOutDir: true,
  },
});
const { renderHome } = await import(
  pathToFileURL(resolve(".cache/seo-ssr/entry-server.js"))
);
const template = await readFile("dist/index.html", "utf8");
if (
  !template.includes('name="description"') ||
  !template.includes("<title>DSA Visualizer |")
)
  throw new Error("Static homepage SEO metadata was not injected.");
const withHead = (pathname) =>
  template.replace(
    /<!--seo:start-->[\s\S]*?<!--seo:end-->/,
    `<!--seo:start-->${seoHead(pathname, seo.siteUrl, seo.noindex)}<!--seo:end-->`,
  );
const rendered = renderHome();
if (!rendered.includes("<h1") || !rendered.includes("/algorithm/bubble-sort"))
  throw new Error(
    "Homepage prerender is missing its heading or crawlable catalog links.",
  );
await writeFile(
  "dist/index.html",
  template.replace(
    '<div id="root"></div>',
    `<div id="root" data-prerendered="true">${rendered}</div>`,
  ),
);
// SPA fallback must not claim every algorithm is the homepage or contain its rendered body.
await writeFile("dist/app.html", withHead("/app"));
for (const path of [
  "/guide",
  "/design",
  ...algorithms
    .filter((item) => !item.comingSoon)
    .map((item) => `/algorithm/${item.slug}`),
]) {
  const directory = resolve(`dist${path}`);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "index.html"), withHead(path));
}
await writeFile("dist/robots.txt", robotsTxt(seo.siteUrl, seo.noindex));
const sitemap = sitemapXml(seo.siteUrl);
if (sitemap) await writeFile("dist/sitemap.xml", sitemap);
console.log(
  `SEO: prerendered homepage; ${algorithms.length} route metadata pages; ${seo.siteUrl || "no public URL configured (local noindex)"}`,
);
