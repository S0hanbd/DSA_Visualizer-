import { seoHead, robotsTxt, sitemapXml } from "../src/seo/site.js";
import { capabilities } from "../src/data/capabilities.js";

export function seoPlugin({ siteUrl, noindex }) {
  return {
    name: "site-seo",
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url, "http://localhost");
        const slug = url.pathname.match(/^\/algorithm\/([^/]+)\/?$/)?.[1];
        const pathname = url.pathname.replace(/\/$/, "");
        if (capabilities[slug] || ["/guide", "/design"].includes(pathname))
          req.url = `${pathname}/index.html${url.search}`;
        else if (pathname && !pathname.split("/").at(-1).includes("."))
          req.url = `/app.html${url.search}`;
        next();
      });
    },
    transformIndexHtml(html, context) {
      const path = context.path === "/index.html" ? "/" : context.path;
      return html.replace(
        /<!--seo:start-->[\s\S]*?<!--seo:end-->/,
        `<!--seo:start-->${seoHead(path, siteUrl, noindex)}<!--seo:end-->`,
      );
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split("?")[0] === "/robots.txt") {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end(robotsTxt(siteUrl, noindex));
        } else if (req.url?.split("?")[0] === "/sitemap.xml") {
          const sitemap = sitemapXml(siteUrl);
          res.statusCode = sitemap ? 200 : 404;
          res.setHeader("Content-Type", "application/xml; charset=utf-8");
          res.end(
            sitemap ||
              "<!-- Set VITE_SITE_URL to generate a production sitemap. -->",
          );
        } else next();
      });
    },
  };
}
