import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const variants = ["singly", "doubly", "circular"];
const route = (kind) => `/algorithm/${kind}-linked-list`;
const start = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();
const finish = (page) => start(page, "Finish operation");
const operation = (page, name) =>
  page
    .getByRole("combobox", { name: "Operation", exact: true })
    .selectOption(name);

test("all variants keep contextual controls, code/history and first-match semantics synchronized", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const kind of variants) {
    await page.goto(route(kind));
    await expect(page.locator(".list-support-panel")).toHaveCount(0);
    await expect(page.getByLabel(/^Index/)).toHaveCount(0);
    await page
      .getByRole("combobox", { name: "Position", exact: true })
      .selectOption("Index");
    await page.getByLabel(/^Index/).fill("1");
    await page.getByLabel(/^Value to insert/).fill("18");
    await start(page, "Start insertion");
    await expect(
      page.getByRole("region", { name: "Selected operation" }),
    ).toContainText("Insert 18 at index 1");
    await expect(
      page.getByRole("button", { name: "Start insertion", exact: true }),
    ).toHaveCount(0);
    await finish(page);
    await expect(page.getByTestId("list-summary")).toContainText(
      "42 → 18 → 18 → 73",
    );
    const before = await page
      .locator('.list-node[data-node-value="18"]')
      .evaluateAll((nodes) =>
        nodes
          .sort(
            (a, b) => Number(a.dataset.nodeIndex) - Number(b.dataset.nodeIndex),
          )
          .map((node) => node.dataset.nodeId),
      );
    await operation(page, "Delete");
    await expect(
      page.getByRole("combobox", { name: "Position", exact: true }),
    ).toHaveCount(0);
    await page.getByLabel(/^Value to delete/).fill("18");
    await start(page, "Start deletion");
    await finish(page);
    await expect(page.getByTestId("list-summary")).toContainText(
      "42 → 18 → 73",
    );
    const after = await page
      .locator('.list-node[data-node-value="18"]')
      .getAttribute("data-node-id");
    expect(after).toBe(before[1]);
    await start(page, "Show code");
    await expect(page.locator(".list-support-panel")).toContainText(
      "bool erase",
    );
    await expect(page.locator(".list-support-panel")).not.toContainText(
      "@release",
    );
    await start(page, "View history");
    await expect(page.locator(".list-support-panel")).toHaveCount(2);
    await page.getByLabel("Select execution step").focus();
    await page.keyboard.press("Home");
    await expect(
      page.getByRole("button", { name: "Return to latest list", exact: true }),
    ).toBeVisible();
    await start(page, "Return to latest list");
    await expect(page.getByTestId("list-size")).toHaveText("3");
    await operation(page, "Traverse");
    await expect(page.getByLabel(/^Value to/)).toHaveCount(0);
    if (kind === "doubly")
      await page
        .getByRole("combobox", { name: "Direction" })
        .selectOption("Backward");
    else
      await expect(
        page.getByRole("combobox", { name: "Direction" }),
      ).toHaveCount(0);
    await start(page, "Start traversal");
    await finish(page);
    await expect(page.locator(".list-quiet-metrics")).toContainText(
      kind === "doubly" ? "73 → 18 → 42" : "42 → 18 → 73",
    );
    if (kind === "circular")
      await expect(page.locator(".list-current-explanation")).toContainText(
        "one cycle complete",
      );
  }
  expect(errors).toEqual([]);
});

test("empty, sole-node, duplicate and maximum lists stay readable and edits support undo", async ({
  page,
}) => {
  for (const kind of variants) {
    await page.goto(route(kind));
    await start(page, "Edit list");
    await start(page, "Clear list");
    await expect(page.getByTestId("list-summary")).toContainText(
      "HEAD → NULL; TAIL → NULL",
    );
    await start(page, "Undo list edit");
    await expect(page.getByTestId("list-size")).toHaveText("3");
    await page.getByLabel("List values", { exact: true }).fill("9999");
    await start(page, "Replace list");
    await expect(page.locator(".list-node")).toHaveCount(1);
    if (kind === "circular")
      await expect(
        page.locator('.list-edge[data-edge-target="node-4"]'),
      ).toHaveCount(1);
    await operation(page, "Delete");
    await page.getByLabel(/^Value to delete/).fill("9999");
    await start(page, "Start deletion");
    await finish(page);
    await expect(page.getByTestId("list-size")).toHaveText("0");
    await page
      .getByLabel("List values", { exact: true })
      .fill(Array(16).fill("9999").join(", "));
    await start(page, "Replace list");
    await expect(page.locator(".list-node")).toHaveCount(16);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await operation(page, "Insert");
    await start(page, "Start insertion");
    await expect(page.getByRole("alert")).toContainText("16 nodes");
    await expect(page.getByLabel(/^Value to insert/)).toBeFocused();
  }
});

test("pause freezes the shared clock and edges remain anchored on intermediate frames", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(route("doubly"));
  await page.getByLabel("Playback speed").focus();
  await page.keyboard.press("Home");
  await page
    .getByRole("combobox", { name: "Position", exact: true })
    .selectOption("Index");
  await page.getByLabel(/^Index/).fill("1");
  await start(page, "Start insertion");
  await expect(page.locator(".list-operation-status")).toHaveText(
    "Creating node",
    { timeout: 10000 },
  );
  await page.waitForFunction(() => {
    const p = Number(document.querySelector(".list-diagram").dataset.progress);
    return p > 0.1 && p < 0.8;
  });
  await start(page, "Pause");
  const frozen = await page
    .locator(".list-diagram")
    .getAttribute("data-progress");
  const positions = await page
    .locator(".list-node")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("transform")));
  await page.waitForTimeout(450);
  await expect(page.locator(".list-diagram")).toHaveAttribute(
    "data-progress",
    frozen,
  );
  expect(
    await page
      .locator(".list-node")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("transform"))),
  ).toEqual(positions);
  const attached = await page.locator(".list-diagram").evaluate((svg) =>
    [...svg.querySelectorAll(".list-edge")].every((edge) => {
      const node = svg.querySelector(
          `[data-node-id="${edge.dataset.edgeSource}"]`,
        ),
        path = edge.querySelector("path");
      return (
        Math.abs(
          Number(path.dataset.startX) -
            (Number(node.dataset.nodeX) +
              (edge.dataset.edgeField === "prev" ? 24 : 160)),
        ) < 0.01 &&
        Math.abs(
          Number(path.dataset.startY) - (Number(node.dataset.nodeY) + 49),
        ) < 0.01
      );
    }),
  );
  expect(attached).toBe(true);
  await start(page, "Play");
  await expect
    .poll(() => page.locator(".list-diagram").getAttribute("data-progress"))
    .not.toBe(frozen);
  await finish(page);
  await start(page, "Restart playback");
  await page.getByLabel("Playback speed").focus();
  await page.keyboard.press("End");
  await start(page, "Play");
  await expect(page.locator(".list-operation-status")).toHaveText("Complete", {
    timeout: 18000,
  });
  await expect(page.getByTestId("list-size")).toHaveText("4");
});

test("desktop, tablet, mobile, dark mode and zoom keep overflow inside the canvas", async ({
  page,
}) => {
  test.setTimeout(60000);
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const kind of variants) {
      await page.goto(route(kind));
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      ).toBe(true);
      await expect(
        page.getByRole("button", { name: "Start insertion", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Restart playback", exact: true }),
      ).toBeVisible();
      await page.screenshot({
        path: `test-results/linked-list-${kind}-${width}.png`,
        fullPage: true,
      });
    }
  }
  await expect(page.locator(".list-diagram")).toHaveAttribute(
    "data-columns",
    "1",
  );
  expect(
    await page
      .locator(".list-node")
      .evaluateAll(
        (nodes) => new Set(nodes.map((node) => node.dataset.nodeY)).size,
      ),
  ).toBe(3);
  expect(
    await page
      .locator(".list-diagram-scroll")
      .evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
  ).toBe(true);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/linked-list-dark-mobile.png",
    fullPage: true,
  });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "24px";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page
    .getByRole("region", { name: "Linked list simulation" })
    .getByLabel(/Node canvas/)
    .focus();
  await page.keyboard.press("ArrowRight");
});

test("keyboard, reduced motion and default light/dark workspace accessibility", async ({
  page,
}) => {
  for (const kind of variants) {
    await page.goto(route(kind));
    await start(page, "Start insertion");
    await start(page, "Pause");
    await page.getByLabel(/Node canvas/).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".list-diagram")).toHaveAttribute(
      "data-progress",
      "1.000",
    );
    await finish(page);
    const result = await new AxeBuilder({ page })
      .include(".linked-list-page")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  const dark = await new AxeBuilder({ page })
    .include(".linked-list-page")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(dark.violations.map((v) => v.id)).toEqual([]);
});

test("code, history, editing and theory panels remain accessible in both themes", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto(route("doubly"));
  await start(page, "Start insertion");
  await finish(page);
  for (const name of ["Show code", "View history", "Edit list", "How it works"])
    await start(page, name);
  await expect(page.locator(".list-support-panel")).toHaveCount(4);
  for (const dark of [false, true]) {
    if (dark) await page.getByLabel("Dark theme").check();
    const result = await new AxeBuilder({ page })
      .include(".list-support-panel")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          reason: n.failureSummary,
        })),
      })),
    ).toEqual([]);
  }
});

test("all tools can stay open, code sits beside the list, and full lists wrap without horizontal scrolling", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const kind of variants) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(route(kind));
    for (const name of [
      "Show code",
      "View history",
      "Edit list",
      "How it works",
    ]) {
      await start(page, name);
      await expect(
        page.getByRole("button", { name, exact: true }),
      ).toHaveAttribute("aria-expanded", "true");
    }
    await expect(page.locator(".list-support-panel")).toHaveCount(4);
    await page.evaluate(() => window.scrollTo(0, 0));
    const workspace = await page.locator(".list-workspace").boundingBox();
    const code = await page.locator(".list-code-panel").boundingBox();
    expect(code.x).toBeGreaterThanOrEqual(workspace.x + workspace.width);
    expect(Math.abs(code.y - workspace.y)).toBeLessThan(2);
    await expect(page.locator(".list-code-panel pre").first()).toContainText(
      "void insert",
    );
    await expect(
      page.locator(".list-code-panel .syntax-line").first(),
    ).toHaveCSS("display", "block");
    await page
      .getByLabel("List values", { exact: true })
      .fill(Array.from({ length: 16 }, (_, i) => 9980 + i).join(", "));
    await start(page, "Replace list");
    const identities = await page
      .locator(".list-node")
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId));
    for (const width of [1440, 1280, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect
        .poll(() =>
          page
            .locator(".list-diagram")
            .evaluate((svg) =>
              Math.abs(svg.width.baseVal.value - svg.parentElement.clientWidth),
            ),
        )
        .toBeLessThanOrEqual(1);
      const layout = await page.locator(".list-diagram").evaluate((svg) => ({
        pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
        canvasFits:
          svg.parentElement.scrollWidth <= svg.parentElement.clientWidth + 1,
        rows: new Set(
          [...svg.querySelectorAll(".list-node")].map(
            (node) => node.dataset.nodeY,
          ),
        ).size,
        nodesFit: [...svg.querySelectorAll(".list-node")].every(
          (node) =>
            Number(node.dataset.nodeX) >= 0 &&
            Number(node.dataset.nodeX) +
              Number(node.querySelector("rect").getAttribute("width")) <=
              svg.width.baseVal.value &&
            Number(node.dataset.nodeY) + 76 <= svg.height.baseVal.value,
        ),
        codeFits: [
          ...document.querySelectorAll(
            '.list-code-panel pre, .list-code-panel [aria-label="Source code"]',
          ),
        ].every((node) => node.scrollWidth <= node.clientWidth + 1),
      }));
      expect(layout).toEqual({
        pageFits: true,
        canvasFits: true,
        rows: expect.any(Number),
        nodesFit: true,
        codeFits: true,
      });
      expect(layout.rows).toBeGreaterThan(1);
      if (width === 1440 && kind === "circular") {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: "test-results/linked-list-sidebar-wrapped.png",
          fullPage: true,
        });
      }
    }
    expect(
      await page
        .locator(".list-node")
        .evaluateAll((nodes) => nodes.map((node) => node.dataset.nodeId)),
    ).toEqual(identities);
    if (kind === "circular")
      await expect(page.locator(".list-return-label")).toHaveCount(1);
    const narrowWorkspace = await page.locator(".list-workspace").boundingBox();
    const narrowCode = await page.locator(".list-code-panel").boundingBox();
    expect(narrowCode.y).toBeGreaterThanOrEqual(
      narrowWorkspace.y + narrowWorkspace.height,
    );
    await start(page, "View history");
    await expect(page.locator(".list-support-panel")).toHaveCount(3);
    for (const name of ["Show code", "Edit list", "How it works"])
      await expect(
        page.getByRole("button", { name, exact: true }),
      ).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("List values", { exact: true })).toHaveValue(
      Array.from({ length: 16 }, (_, i) => 9980 + i).join(", "),
    );
  }
});
