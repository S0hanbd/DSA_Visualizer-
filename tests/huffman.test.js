import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHuffman,
  canvasSize,
  huffmanCode,
  huffmanExamples,
  layoutForest,
  parseText,
  parseWeights,
} from "../src/logic/huffmanSimulation.js";

test("lecture examples give the codes and totals on the slides", () => {
  const apple = buildHuffman(huffmanExamples.apple);
  assert.deepEqual(apple.finalCodes, {
    a: "000",
    p: "11",
    l: "001",
    e: "10",
    " ": "011",
    i: "010",
  });
  assert.deepEqual(
    apple.sizes.map((s) => s.bits),
    [72, 27, 22],
  );
  assert.deepEqual(buildHuffman(huffmanExamples.letters).finalCodes, {
    A: "00",
    B: "11011",
    C: "011",
    D: "111",
    E: "11010",
    F: "010",
    G: "10",
    H: "1100",
  });
  assert.equal(buildHuffman(huffmanExamples.five).pathLength, 29);
});

test("any input yields a smallest-cost, prefix-free code", () => {
  let seed = 7;
  const random = (n) =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
  for (let run = 0; run < 200; run++) {
    const weights = Array.from({ length: 2 + random(9) }, () => 1 + random(50));
    // Optimal cost is the sum of every join, whichever way ties go.
    const queue = [...weights];
    let best = 0;
    while (queue.length > 1) {
      queue.sort((a, b) => a - b);
      const joined = queue.shift() + queue.shift();
      best += joined;
      queue.push(joined);
    }
    const trace = buildHuffman({ weights: weights.join(",") });
    assert.equal(trace.pathLength, best);
    const codes = Object.values(trace.finalCodes);
    for (const a of codes)
      assert.equal(codes.filter((b) => b.startsWith(a)).length, 1);
  }
});

test("every step has a code line and a drawable, in-bounds layout", () => {
  for (const example of Object.values(huffmanExamples)) {
    const { steps, nodes, root, items } = buildHuffman(example);
    const { width, height } = canvasSize(nodes, root, items.length);
    for (const step of steps) {
      if (!["start", "done"].includes(step.event))
        assert.ok(huffmanCode.includes(`// @${step.event}`), step.event);
      for (const { x, y } of Object.values(
        layoutForest(nodes, step.forest, width),
      ))
        assert.ok(x > 0 && x < width && y > 0 && y < height);
    }
  }
});

test("bad input is rejected", () => {
  assert.throws(() => parseText("aaaa"));
  assert.throws(() => parseText("abcdefghijk"));
  assert.throws(() => parseText("আমি"));
  assert.throws(() => parseWeights("5"));
  assert.throws(() => parseWeights("A:0, B:2"));
  assert.throws(() => parseWeights("A:1, A:2"));
});
