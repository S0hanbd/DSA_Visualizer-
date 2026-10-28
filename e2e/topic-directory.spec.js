import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { algorithms, categories } from "../src/data/algorithms.js";

test("compact topic directory follows the primary cards and keeps the complete catalog in HTML", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  const directory = page.locator("#topic-directory");
  await expect(directory.locator("summary")).toHaveCount(categories.length);
  await expect(directory.locator("details[open]")).toHaveCount(0);
  await expect(directory.locator("nav a")).toHaveCount(algorithms.length);
  expect(
    await page.evaluate(() => {
      const primary = document.querySelector("#algorithms");
      const directory = document.querySelector("#topic-directory");
      return Boolean(
        primary.compareDocumentPosition(directory) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }),
  ).toBe(true);
  expect((await directory.boundingBox()).height).toBeLessThan(650);
  await directory.screenshot({
    path: "test-results/topic-directory-desktop.png",
  });
});

test("topic disclosures work independently with keyboard controls and navigate to real visualizers", async ({
  page,
}) => {
  await page.goto("/");
  const directory = page.locator("#topic-directory");
  const sorting = directory
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "Sorting" }) });
  const searching = directory
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: "Searching" }) });
  await sorting.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(sorting).toHaveAttribute("open", "");
  await expect(sorting.getByRole("link")).toHaveCount(9);
  await searching.locator("summary").click();
  await expect(sorting).toHaveAttribute("open", "");
  await expect(searching).toHaveAttribute("open", "");
  await sorting.locator("summary").focus();
  await page.keyboard.press("Space");
  await expect(sorting).not.toHaveAttribute("open", "");
  await expect(searching).toHaveAttribute("open", "");
  await searching
    .getByRole("link", { name: "Binary Search", exact: true })
    .click();
  await expect(page).toHaveURL(/\/algorithm\/binary-search$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Binary Search", exact: true }),
  ).toBeVisible();
});

test("directory is responsive and accessible in light and dark themes, collapsed and expanded", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  for (const dark of [false, true]) {
    await page.getByLabel("Dark theme").setChecked(dark);
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      const directory = page.locator("#topic-directory");
      for (const expanded of [false, true]) {
        await directory.locator("details").evaluateAll(
          (items, open) =>
            items.forEach((item) => {
              item.open = open;
            }),
          expanded,
        );
        const result = await new AxeBuilder({ page })
          .include("#topic-directory")
          .withTags(["wcag2a", "wcag2aa"])
          .analyze();
        expect(
          result.violations.map((item) => ({
            id: item.id,
            targets: item.nodes.map((node) => node.target),
          })),
        ).toEqual([]);
      }
      await directory.locator("details").evaluateAll((items) =>
        items.forEach((item) => {
          item.open = false;
        }),
      );
      if (width === 390)
        await directory.screenshot({
          path: `test-results/topic-directory-mobile-${dark ? "dark" : "light"}.png`,
          style: "header { visibility: hidden !important; }",
        });
    }
  }
});
