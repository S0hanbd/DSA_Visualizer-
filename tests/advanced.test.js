import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFractionalKnapsack as knapsack,
  buildJobScheduling as jobs,
  buildBellmanFord as bellman,
  buildFloydWarshall as floyd,
  buildStringMatching as naive,
  buildRabinKarp as rabin,
  buildZeroOneKnapsack as zeroOne,
  buildLCS as lcs,
  buildEditDistance as edit,
  buildLIS as lis,
  buildKMP as kmp,
  stringHash,
  advancedExamples,
  advancedBuilders,
} from "../src/logic/advancedSimulations.js";
test("fractional selection, zero capacity and invalid weights", () => {
  const r = knapsack(advancedExamples["fractional-knapsack"]).result;
  assert.equal(r.totalValue, 240);
  assert.equal(r.selected[2].fraction, 2 / 3);
  assert.equal(
    knapsack({ ...advancedExamples["fractional-knapsack"], capacity: 0 }).result
      .totalValue,
    0,
  );
  assert.throws(
    () => knapsack({ capacity: 1, items: [{ weight: 0, value: 1 }] }),
    /Weight/,
  );
  assert.throws(() => knapsack({ capacity: -1, items: [] }));
});
test("unit jobs respect deadlines and deterministic input-order ties", () => {
  assert.equal(
    jobs(advancedExamples["job-scheduling"]).result.totalProfit,
    142,
  );
  assert.equal(
    jobs({
      jobs: [
        { id: "first", deadline: 1, profit: 10 },
        { id: "second", deadline: 1, profit: 10 },
      ],
    }).result.slots[0].id,
    "first",
  );
  assert.throws(() => jobs({ jobs: [{ deadline: 0, profit: 1 }] }));
});
test("Bellman Ford handles unreachable nodes and only reachable negative cycles", () => {
  const r = bellman(advancedExamples["bellman-ford"]).result;
  assert.equal(r.distances.C, 2);
  assert.equal(r.distances.D, Infinity);
  const nodes = ["A", "B", "C"];
  const edges = [
    { source: "B", target: "C", weight: -2 },
    { source: "C", target: "B", weight: 1 },
  ];
  assert.equal(
    bellman({ nodes, edges, start: "A" }).result.outcome,
    "complete",
  );
  assert.equal(
    bellman({
      nodes,
      edges: [{ source: "A", target: "B", weight: 0 }, ...edges],
      start: "A",
    }).result.distances.C,
    -Infinity,
  );
});
test("Floyd Warshall marks unreachable and cycle-affected pairs", () => {
  const r = floyd(advancedExamples["floyd-warshall"]).result;
  assert.equal(r.distances[0][2], 2);
  assert.equal(r.distances[2][0], Infinity);
  const cycle = floyd({
    nodes: ["A", "B", "C"],
    edges: [
      { source: "A", target: "B", weight: -2 },
      { source: "B", target: "A", weight: 1 },
    ],
  }).result;
  assert.equal(cycle.distances[0][1], -Infinity);
  assert.equal(cycle.distances[2][0], Infinity);
});
test("both matchers report overlaps, empty boundaries and longer patterns", () => {
  for (const build of [naive, rabin]) {
    assert.deepEqual(
      build({ text: "AAAA", pattern: "AA" }).result.matches,
      [0, 1, 2],
    );
    assert.deepEqual(
      build({ text: "AB", pattern: "" }).result.matches,
      [0, 1, 2],
    );
    assert.deepEqual(build({ text: "", pattern: "A" }).result.matches, []);
    assert.throws(() => build({ text: "é", pattern: "é" }), /ASCII/);
  }
});
test("Rabin Karp verifies characters when different windows have equal hashes", () => {
  const words = [];
  for (let a = 65; a < 91; a++)
    for (let b = 65; b < 91; b++) words.push(String.fromCharCode(a, b));
  const first = words[0],
    collision = words.find(
      (w) => w !== first && stringHash(w) === stringHash(first),
    );
  const result = rabin({ text: collision, pattern: first }).result;
  assert.deepEqual(result.matches, []);
  assert.equal(result.collisions, 1);
});
test("0/1 knapsack solves classic cases and rejects fractional or oversized weights", () => {
  const r = zeroOne(advancedExamples["zero-one-knapsack"]).result;
  assert.equal(r.best, 9);
  assert.deepEqual(r.selected, ["B", "C"]);
  assert.equal(r.table.length, 5);
  assert.equal(r.table[0].length, 8);
  const classic = zeroOne({
    capacity: 5,
    items: [
      { weight: 1, value: 60 },
      { weight: 2, value: 100 },
      { weight: 3, value: 120 },
    ],
  }).result;
  assert.equal(classic.best, 220);
  assert.deepEqual(classic.selected, ["2", "3"]);
  assert.equal(
    zeroOne({ capacity: 0, items: [{ weight: 1, value: 5 }] }).result.best,
    0,
  );
  assert.equal(zeroOne({ capacity: 4, items: [] }).result.best, 0);
  assert.throws(() =>
    zeroOne({ capacity: 5, items: [{ weight: 1.5, value: 1 }] }),
  );
  assert.throws(() => zeroOne({ capacity: 21, items: [] }));
});
test("LCS and edit distance reach known final values", () => {
  const l = lcs(advancedExamples.lcs).result;
  assert.equal(l.length, 4);
  assert.equal(l.table[7][6], 4);
  assert.equal(l.subsequence.length, 4);
  assert.equal(lcs({ a: "", b: "ABC" }).result.length, 0);
  assert.equal(lcs({ a: "ABC", b: "DEF" }).result.length, 0);
  assert.equal(edit({ a: "kitten", b: "sitting" }).result.distance, 3);
  assert.equal(edit({ a: "", b: "abc" }).result.distance, 3);
  assert.equal(edit({ a: "same", b: "same" }).result.distance, 0);
  assert.equal(edit({ a: "flaw", b: "lawn" }).result.distance, 2);
  assert.throws(() => lcs({ a: "x".repeat(21), b: "y" }));
  assert.throws(() => edit({ a: "é", b: "e" }), /ASCII|printable/);
});
test("DP steps highlight an active cell with dependencies inside the table", () => {
  for (const slug of ["zero-one-knapsack", "lcs", "edit-distance"]) {
    const { steps } = advancedBuilders[slug](advancedExamples[slug]);
    const cell = steps.find((s) => s.state.active);
    assert.ok(cell.state.deps.length >= 1, slug);
    for (const [i, j] of [cell.state.active, ...cell.state.deps]) {
      assert.ok(i >= 0 && i < cell.state.table.length, slug);
      assert.ok(j >= 0 && j < cell.state.table[0].length, slug);
    }
  }
});
test("LIS dp array gives length 4 for the classic example", () => {
  const r = lis(advancedExamples.lis).result;
  assert.equal(r.length, 4);
  assert.deepEqual(r.dp, [1, 1, 1, 2, 2, 3, 4, 4]);
  assert.equal(r.sequence.length, 4);
  for (let i = 1; i < r.sequence.length; i++)
    assert.ok(r.sequence[i - 1] < r.sequence[i]);
  assert.equal(lis({ values: [] }).result.length, 0);
  assert.equal(lis({ values: [5, 5, 5] }).result.length, 1);
  assert.equal(lis({ values: [1, 2, 3, 4] }).result.length, 4);
  assert.throws(() => lis({ values: [1.5] }));
});
test("KMP builds the LPS table and finds every overlapping match", () => {
  assert.deepEqual(
    kmp({ text: "AAAA", pattern: "AA" }).result.matches,
    [0, 1, 2],
  );
  assert.deepEqual(kmp({ text: "ABABABA", pattern: "ABA" }).result.matches, [
    0, 2, 4,
  ]);
  assert.deepEqual(kmp(advancedExamples.kmp).result.matches, [7]);
  assert.deepEqual(kmp({ text: "x", pattern: "ABABCABAB" }).result.lps, [
    0, 0, 1, 2, 0, 1, 2, 3, 4,
  ]);
  assert.deepEqual(kmp({ text: "AB", pattern: "" }).result.matches, [0, 1, 2]);
  assert.deepEqual(kmp({ text: "AB", pattern: "ABC" }).result.matches, []);
  assert.throws(() => kmp({ text: "é", pattern: "é" }), /ASCII/);
});
test("all eleven examples generate deterministic snapshots", () => {
  for (const [slug, builder] of Object.entries(advancedBuilders))
    assert.deepEqual(
      builder(advancedExamples[slug]),
      builder(advancedExamples[slug]),
    );
});
