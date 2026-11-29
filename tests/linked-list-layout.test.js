import test from "node:test";
import assert from "node:assert/strict";
import {
  listLayoutMetrics,
  projectListPosition,
  referenceGeometry,
  referencePath,
  pointOnReference,
} from "../src/logic/linkedListLayout.js";

test("list slots wrap in traversal order with readable nodes inside the available width", () => {
  for (const width of [136, 184])
    for (const available of [250, 320, 500, 800, 1200]) {
      const metrics = listLayoutMetrics(available, width);
      const positions = Array.from({ length: 16 }, (_, slot) =>
        projectListPosition({ slot, lane: 0 }, metrics),
      );
      assert.equal(metrics.canvasWidth, available);
      for (const [index, position] of positions.entries()) {
        assert.ok(position.x >= 0 && position.x + width <= available);
        if (index) {
          const previous = positions[index - 1];
          if (position.y === previous.y)
            assert.ok(position.x >= previous.x + width);
          else {
            assert.ok(position.y > previous.y + 76);
            assert.equal(position.x, positions[0].x);
          }
        }
      }
      if (available === 250)
        assert.equal(new Set(positions.map((p) => p.y)).size, 16);
      for (let slot = 0; slot < 16; slot += 0.5) {
        const detached = projectListPosition({ slot, lane: -1 }, metrics);
        assert.ok(
          detached.x >= 0 && detached.x + width <= available && detached.y >= 0,
        );
      }
    }
});

test("NEXT, PREV, NULL and circular routes stay in bounds and traversal follows their exact endpoints", () => {
  for (const width of [136, 184])
    for (const available of [250, 500, 1200]) {
      const metrics = listLayoutMetrics(available, width);
      const positions = Array.from({ length: 16 }, (_, slot) =>
        projectListPosition({ slot, lane: 0 }, metrics),
      );
      const bottom = positions.at(-1).y + 172;
      const check = (from, to, field, returnEdge = false) => {
        const route = referenceGeometry(from, to, field, width, {
          canvasWidth: available,
          returnEdge,
          returnY: bottom,
        });
        assert.deepEqual(route.start, {
          x: from.x + (field === "prev" ? 24 : width - 24),
          y: from.y + 49,
        });
        if (to)
          assert.deepEqual(
            route.end,
            returnEdge
              ? { x: to.x + 38, y: to.y + 76 }
              : {
                  x: to.x + (field === "prev" ? width : 0),
                  y: to.y + (field === "prev" ? 65 : 26),
                },
          );
        assert.deepEqual(pointOnReference(route, 0), route.start);
        const last = pointOnReference(route, 1);
        assert.ok(
          Math.hypot(last.x - route.end.x, last.y - route.end.y) < 1e-8,
        );
        for (const segment of route.segments)
          for (const p of segment)
            assert.ok(
              p.x >= 0 && p.x <= available && p.y >= 0 && p.y <= bottom,
            );
        for (let t = 0; t <= 1; t += 0.05) {
          const p = pointOnReference(route, t);
          assert.ok(
            Number.isFinite(p.x) &&
              p.x >= 0 &&
              p.x <= available &&
              p.y >= 0 &&
              p.y <= bottom + 1e-8,
            JSON.stringify({ p, bottom, t, width, available }),
          );
        }
        assert.ok(!referencePath(route).includes("NaN"));
        assert.equal(Boolean(route.label), returnEdge);
      };
      positions.forEach((from, index) => {
        check(from, positions[index + 1], "next");
        if (width === 184) check(from, positions[index - 1], "prev");
      });
      check(positions.at(-1), positions[0], "next", true);
      check(positions[0], positions[0], "next", true);
    }
});

test("stack column: node k sits directly below node k-1 and the pending lane is above the top", async () => {
  const { stackPosition, STACK_PITCH } =
    await import("../src/logic/linkedListLayout.js");
  const m = listLayoutMetrics(570, 136);
  const p = [0, 1, 2].map((slot) => stackPosition({ slot, lane: 0 }, m));
  assert.ok(p.every((q) => q.x === p[0].x));
  assert.equal(p[1].y - p[0].y, STACK_PITCH);
  const pending = stackPosition({ slot: 0, lane: -1 }, m, STACK_PITCH);
  assert.ok(
    pending.y + 76 < stackPosition({ slot: 0, lane: 0 }, m, STACK_PITCH).y,
  );
});
