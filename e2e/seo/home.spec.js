import { test, expect } from "@playwright/test";
import { algorithms } from "../../src/data/algorithms.js";
import { HOME_TITLE, HOME_DESCRIPTION } from "../../src/seo/site.js";

const production = "https://seo-check.vercel.app";

test("raw production response contains homepage metadata, JSON-LD, content, and crawlable links without JavaScript", async ({
  request,
  browser,
}) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('data-prerendered="true"');
  expect(html).toContain(
    'rel="canonical" href="https://seo-check.vercel.app/"',
  );
  expect(html).toContain('name="description"');
  expect(html).toContain('id="site-schema"');
  for (const algorithm of algorithms)
    expect(html).toContain(`href="/algorithm/${algorithm.slug}"`);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4175/");
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: /Find your next\s*topic\./,
    }),
  ).toBeVisible();
  const directory = page.getByRole("navigation", {
    name: "All data structure and algorithm visualizations",
  });
  await expect(directory.locator("a")).toHaveCount(algorithms.length);
  await directory.locator("summary").filter({ hasText: "Searching" }).click();
  await expect(
    directory.getByRole("link", { name: "Binary Search", exact: true }),
  ).toBeVisible();
  await context.close();
});

test("homepage hydrates cleanly, preserves search/theme controls and restores metadata after navigation", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/?utm_source=seo-test");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    HOME_DESCRIPTION,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${production}/`,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "index, follow, max-image-preview:large",
  );
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    1,
  );
  const schema = JSON.parse(await page.locator("#site-schema").textContent());
  expect(schema["@graph"][0].url).toBe(`${production}/`);
  await page.getByLabel("Search algorithms").fill("Binary Search");
  await expect(page.locator("#algorithms h3")).toHaveText([
    "Binary Search",
    "Binary Search Tree",
  ]);
  await page.getByLabel("Dark theme").check();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.getByLabel("Dark theme")).toBeChecked();
  await page
    .locator("#topic-directory summary")
    .filter({ hasText: "Searching" })
    .click();
  await page
    .getByRole("navigation", {
      name: "All data structure and algorithm visualizations",
    })
    .getByRole("link", { name: "Binary Search", exact: true })
    .click();
  await expect(page).toHaveTitle("Binary Search Visualizer | DSA Visualizer");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `${production}/algorithm/binary-search`,
  );
  await expect(page.locator("#site-schema")).toHaveCount(0);
  await page
    .getByRole("link", { name: "DSA Visualizer Premium learning lab" })
    .click();
  await expect(page).toHaveTitle(HOME_TITLE);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator("#site-schema")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("static crawler endpoints, social preview and direct route metadata are served as actual files", async ({
  request,
}) => {
  const robots = await request.get("/robots.txt");
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toContain(`Sitemap: ${production}/sitemap.xml`);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("xml");
  const xml = await sitemap.text();
  expect((xml.match(/<loc>/g) || []).length).toBe(algorithms.length + 2);
  expect(xml).not.toContain("localhost");
  expect(xml).not.toContain("/design");
  const image = await request.get("/social-preview.png");
  expect(image.headers()["content-type"]).toContain("image/png");
  const bytes = await image.body();
  expect(bytes.readUInt32BE(16)).toBe(1200);
  expect(bytes.readUInt32BE(20)).toBe(630);
  const favicon = await request.get("/favicon.svg");
  expect(favicon.headers()["content-type"]).toContain("svg");
  const algorithm = await request.get("/algorithm/binary-search");
  expect(await algorithm.text()).toContain(
    "<title>Binary Search Visualizer | DSA Visualizer</title>",
  );
  expect(await algorithm.text()).not.toContain('data-prerendered="true"');
  const fallback = await request.get("/app.html");
  expect(await fallback.text()).not.toContain('rel="canonical"');
  expect(await fallback.text()).toContain('content="noindex, follow"');
});

test("homepage remains within mobile and desktop windows", async ({ page }) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
});
