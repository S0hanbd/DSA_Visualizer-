import { chromium } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Reproducible, code-native share card; PNG is served to social link crawlers.
const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.goto(pathToFileURL(resolve("public/social-preview.svg")).href);
  await page.screenshot({ path: "public/social-preview.png" });
} finally {
  await browser.close();
}
