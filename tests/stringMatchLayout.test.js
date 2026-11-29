import test from "node:test";
import assert from "node:assert/strict";
import {
  cellSize,
  cellsPerLine,
  findDemoStep,
  patternCellState,
  splitLines,
  textCellState,
} from "../src/components/sim/stringMatchLayout.js";
import {
  advancedBuilders,
  advancedExamples,
} from "../src/logic/advancedSimulations.js";

test("cellsPerLine never returns less than one cell", () => {
  assert.equal(cellsPerLine(0), 1);
  assert.equal(cellsPerLine(84), 2);
  assert.equal(cellsPerLine(300), 7);
});

test("splitLines keeps every pattern cell aligned to its text index", () => {
  const lines = splitLines(12, 5, 7, 5);
  assert.deepEqual(
    lines.map((l) => [l.from, l.to]),
    [
      [0, 5],
      [5, 10],
      [10, 12],
    ],
  );
  assert.deepEqual(lines[0].pattern, []);
  assert.deepEqual(lines[1].pattern, [
    { j: 0, col: 2 },
    { j: 1, col: 3 },
    { j: 2, col: 4 },
  ]);
  assert.deepEqual(lines[2].pattern, [
    { j: 3, col: 0 },
    { j: 4, col: 1 },
  ]);
  const one = splitLines(12, 5, 7, 99);
  assert.equal(one.length, 1);
  assert.equal(one[0].pattern[0].col, 7);
});

test("splitLines keeps cells that hang past the end of the text", () => {
  const [line] = splitLines(4, 3, 3, 4);
  assert.deepEqual(
    line.pattern.map((c) => c.col),
    [3, 4, 5],
  );
});

for (const slug of ["string-matching", "rabin-karp", "kmp"]) {
  test(`${slug} default demo step is a real compare at window 7, text 9`, () => {
    const steps = advancedBuilders[slug](advancedExamples[slug]).steps;
    const i = findDemoStep(steps);
    assert.ok(i > 0);
    assert.equal(steps[i].event, "compare");
    assert.equal(steps[i].state.start, 7);
    assert.equal(steps[i].state.active[0], 9);
    const s = steps[i].state;
    assert.equal(textCellState(s, 9), "looking");
    assert.equal(textCellState(s, 7), "done");
    assert.equal(patternCellState(s, 2), "looking");
    assert.equal(patternCellState(s, 0), "done");
    assert.equal(patternCellState(s, 4), "plain");
  });
}

test("findDemoStep falls back to step 0", () => {
  assert.equal(findDemoStep([{ event: "start", state: {} }]), 0);
});

test("steps emit one event at a time: mismatch then slide, then match", () => {
  const ev = advancedBuilders["string-matching"]({
    text: "ABAB",
    pattern: "ABB",
  }).steps.map((s) => s.event);
  assert.deepEqual(ev.slice(0, 7), [
    "start",
    "compare",
    "compare",
    "compare",
    "mismatch",
    "slide",
    "compare",
  ]);
  const rk = advancedBuilders["rabin-karp"](advancedExamples["rabin-karp"]);
  const slide = rk.steps.find((s) => s.event === "slide").state;
  const r = slide.slide;
  assert.equal(r.after, slide.windowHash);
  assert.equal(
    ((((r.before - r.out * slide.power) % 101) + 101) * 256 + r.inc) % 101,
    r.after,
  );
});

test("a confirmed match marks the whole window done", () => {
  const steps = advancedBuilders.kmp(advancedExamples.kmp).steps;
  const s = steps.find((x) => x.event === "match").state;
  assert.equal(textCellState(s, 11), "done");
  assert.equal(textCellState(s, 6), "plain");
  assert.equal(patternCellState(s, 4), "done");
});

test("cellSize shrinks toward 28px before the row wraps", () => {
  assert.equal(cellSize(null, 12), 36);
  assert.equal(cellSize(1000, 12), 36);
  assert.equal(cellSize(480, 12), 34);
  assert.equal(cellSize(200, 12), 28);
  assert.equal(cellsPerLine(480, cellSize(480, 12)), 12);
});
