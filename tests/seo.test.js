import test from "node:test";
import assert from "node:assert/strict";
import { algorithms, categories } from "../src/data/algorithms.js";
import {
  HOME_TITLE,
  HOME_DESCRIPTION,
  resolveSeoEnvironment,
  pageSeo,
  homeStructuredData,
  seoHead,
  safeJsonLd,
  sitemapXml,
  robotsTxt,
} from "../src/seo/site.js";

test("SEO chooses the stable Vercel production domain and allows a future custom domain", () => {
  assert.deepEqual(
    resolveSeoEnvironment({
      VERCEL_ENV: "production",
      VERCEL_PROJECT_PRODUCTION_URL: "dsa-test.vercel.app",
      VERCEL_URL: "temporary-deploy.vercel.app",
    }),
    { siteUrl: "https://dsa-test.vercel.app", noindex: false },
  );
  assert.equal(
    resolveSeoEnvironment({
      VITE_SITE_URL: "https://learn.example.org/",
      VERCEL_PROJECT_PRODUCTION_URL: "old.vercel.app",
    }).siteUrl,
    "https://learn.example.org",
  );
  assert.equal(
    resolveSeoEnvironment({
      VITE_VERCEL_PROJECT_PRODUCTION_URL: "dsa-test.vercel.app",
    }).siteUrl,
    "https://dsa-test.vercel.app",
  );
});

test("local and preview environments do not get indexed or use temporary deployment URLs", () => {
  assert.deepEqual(
    resolveSeoEnvironment({ VERCEL_URL: "temporary.vercel.app" }),
    { siteUrl: "", noindex: true },
  );
  assert.equal(
    resolveSeoEnvironment({
      VERCEL_ENV: "preview",
      VERCEL_PROJECT_PRODUCTION_URL: "dsa-test.vercel.app",
    }).noindex,
    true,
  );
  assert.equal(
    resolveSeoEnvironment({
      VITE_SITE_URL: "https://learn.example.org",
      VITE_NOINDEX: "true",
    }).noindex,
    true,
  );
  assert.throws(
    () => resolveSeoEnvironment({ VERCEL_ENV: "production" }),
    /Enable Vercel/,
  );
  for (const url of [
    "http://example.com",
    "https://example.com/path",
    "https://example.com?query=1",
    "https://example.com/#hash",
    "https://user:pass@example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://example.com:8080",
  ])
    assert.throws(() => resolveSeoEnvironment({ VITE_SITE_URL: url }));
});

test("homepage head has descriptive metadata, a self-canonical, and safe consistent structured data", () => {
  const site = "https://dsa-test.vercel.app",
    head = seoHead("/", site, false);
  assert.ok(HOME_TITLE.length <= 60 && HOME_DESCRIPTION.length <= 160);
  for (const value of [
    'rel="canonical"',
    `${site}/`,
    'property="og:image"',
    `${site}/social-preview.png`,
    'name="twitter:card"',
    'content="summary_large_image"',
    'content="index, follow, max-image-preview:large"',
    'id="site-schema"',
  ])
    assert.ok(head.includes(value), value);
  const schema = homeStructuredData(site);
  assert.deepEqual(
    schema["@graph"].map((item) => item["@type"]),
    ["WebSite", "WebPage"],
  );
  assert.equal(schema["@graph"][0].url, `${site}/`);
  assert.ok(
    !head.includes("aggregateRating") &&
      !head.includes("SearchAction") &&
      !head.includes("FAQPage"),
  );
  assert.ok(!safeJsonLd({ name: "</script><img src=x>" }).includes("<"));
});

test("route changes do not reuse the homepage canonical, schema or title", () => {
  const site = "https://dsa-test.vercel.app";
  for (const algorithm of algorithms) {
    const path = `/algorithm/${algorithm.slug}`,
      page = pageSeo(path, site);
    assert.equal(page.url, site + path);
    assert.ok(page.title.includes(algorithm.title));
    assert.ok(!seoHead(path, site).includes('id="site-schema"'));
  }
  assert.equal(pageSeo("/design", site).noindex, true);
  assert.equal(pageSeo("/unknown", site).url, "");
  assert.equal(pageSeo("/", "", true).url, "");
  assert.ok(!seoHead("/", "", true).includes('rel="canonical"'));
});

test("sitemap and visible topic directory cover available canonical routes, without aliases or fabricated dates", () => {
  const site = "https://dsa-test.vercel.app",
    sitemap = sitemapXml(site);
  const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => match[1],
  );
  assert.equal(
    paths.length,
    algorithms.filter((item) => !item.comingSoon).length + 2,
  );
  assert.equal(new Set(paths).size, paths.length);
  assert.ok(paths.includes(`${site}/`) && paths.includes(`${site}/guide`));
  assert.ok(
    !sitemap.includes("lastmod") &&
      !sitemap.includes("<priority>") &&
      !sitemap.includes("/design") &&
      !sitemap.includes("/sorting<"),
  );
  const directory = new Set(
    categories.flatMap((category) => category.algorithms),
  );
  for (const algorithm of algorithms)
    if (!algorithm.comingSoon) assert.ok(directory.has(algorithm.slug));
  assert.ok(robotsTxt(site, false).includes(`Sitemap: ${site}/sitemap.xml`));
  assert.ok(!robotsTxt(site, true).includes("Sitemap:"));
  assert.equal(sitemapXml(""), null);
});
