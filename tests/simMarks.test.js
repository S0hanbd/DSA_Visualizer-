import test from "node:test";
import assert from "node:assert/strict";
import {
  cellMarks,
  cornerGlyph,
  markStyle,
} from "../src/components/sim/marks.js";

test("cellMarks reads grid, index and id keys", () => {
  const marks = {
    looking: ["1,2"],
    deps: ["0,2", 3],
    done: ["a"],
    crossed: ["a"],
  };
  assert.equal(cellMarks(marks, "1,2").looking, true);
  assert.equal(cellMarks(marks, "0,2").dep, true);
  assert.equal(cellMarks(marks, 3).dep, true);
  assert.equal(cellMarks(marks, "1,2").dep, false);
  assert.equal(cellMarks(undefined, "x").done, false);
  assert.equal(cornerGlyph(cellMarks(marks, "a")), "✕");
});

test("markStyle uses tokens only", () => {
  const s = markStyle(cellMarks({ changing: [1], dimmed: [1] }, 1));
  assert.equal(s.borderColor, "var(--sim-changing)");
  assert.equal(s.background, "var(--sim-changing-tint)");
  assert.equal(s.opacity, "var(--sim-dimmed-opacity)");
  assert.equal(
    markStyle(cellMarks({ deps: [1] }, 1)).background,
    "transparent",
  );
});
