// Final output of every step generator vs. an independent reference written here.
import test from "node:test";
import assert from "node:assert/strict";
import { buildBubbleSortSteps } from "../src/logic/bubbleSortSimulation.js";
import {
  buildSelectionSortSteps,
  buildInsertionSortSteps,
  buildMergeSortSteps,
  buildQuickSortSteps,
  buildHeapSortSteps,
  buildShellSortSteps,
  buildCountingSortSteps,
  buildRadixSortSteps,
  buildLinearSearchSteps,
  buildBinarySearchSteps,
} from "../src/logic/simulations.js";
import {
  buildFractionalKnapsack,
  buildJobScheduling,
  buildBellmanFord,
  buildFloydWarshall,
  buildStringMatching,
  buildRabinKarp,
  buildKMP,
  buildZeroOneKnapsack,
  buildLCS,
  buildEditDistance,
  buildLIS,
  advancedExamples,
} from "../src/logic/advancedSimulations.js";
import { buildNQueensSteps } from "../src/logic/nQueensSimulation.js";
import { runGraphColoring } from "../src/logic/graphColoringSimulation.js";

const RUNS = 50;
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mk = (seed) => {
  const r = mulberry32(seed);
  return { r, int: (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)) };
};
const ids = (n) => Array.from({ length: n }, (_, i) => `N${i}`);
const cases = (seed, gen) =>
  Array.from({ length: RUNS }, (_, i) => gen(mk(seed + i * 7919), i));

// ---------- sorting ----------
const sorts = {
  bubble: buildBubbleSortSteps,
  selection: buildSelectionSortSteps,
  insertion: buildInsertionSortSteps,
  merge: buildMergeSortSteps,
  quick: buildQuickSortSteps,
  heap: buildHeapSortSteps,
  shell: buildShellSortSteps,
  counting: buildCountingSortSteps,
  radix: buildRadixSortSteps,
};
const randArray = ({ int }) => {
  const hi = int(0, 1) ? 999 : 12; // small range forces duplicates
  return Array.from({ length: int(1, 20) }, () => int(1, hi));
};
for (const [name, build] of Object.entries(sorts))
  test(`${name} sort final array matches reference`, () => {
    const inputs = [[64, 34, 25, 12, 22, 11, 90], [5], [3, 3, 3], [9, 8, 7, 1]];
    inputs.push(...cases(100, randArray));
    for (const a of inputs) {
      const got = build([...a]).at(-1).array;
      assert.deepEqual(got, [...a].sort((x, y) => x - y), `input ${a}`);
    }
  });

// ---------- searching ----------
const searchCases = () => [
  { a: [64, 34, 25, 12, 22, 11, 90], t: 37 },
  ...cases(200, (g) => {
    const a = randArray(g);
    return { a, t: g.int(0, 1) ? a[g.int(0, a.length - 1)] : g.int(1, 999) };
  }),
];
test("linear search matches indexOf", () => {
  for (const { a, t } of searchCases()) {
    const last = buildLinearSearchSteps([...a], t).at(-1);
    const i = a.indexOf(t);
    if (i < 0) assert.equal(last.status, "Not Found", `${a} / ${t}`);
    else {
      assert.equal(last.status, "Found", `${a} / ${t}`);
      assert.equal(last.index, i, `${a} / ${t}`);
    }
  }
});
test("binary search finds a valid index or reports not found", () => {
  for (const { a, t } of searchCases()) {
    const last = buildBinarySearchSteps([...a], t).at(-1);
    const sorted = [...a].sort((x, y) => x - y);
    if (!sorted.includes(t)) assert.equal(last.status, "Not Found", `${a} / ${t}`);
    else {
      assert.equal(last.status, "Found", `${a} / ${t}`);
      assert.equal(sorted[last.index], t, `${a} / ${t}`);
    }
  }
});

// ---------- greedy ----------
test("fractional knapsack total value matches greedy by ratio", () => {
  const ref = (cap, items) => {
    let left = cap,
      total = 0;
    for (const it of [...items].sort((x, y) => y.value * x.weight - x.value * y.weight)) {
      const take = Math.min(left, it.weight);
      total += (take / it.weight) * it.value;
      left -= take;
    }
    return total;
  };
  const inputs = [advancedExamples["fractional-knapsack"]];
  inputs.push(
    ...cases(400, ({ int }) => ({
      capacity: int(0, 60),
      items: Array.from({ length: int(0, 12) }, (_, i) => ({
        id: `I${i}`,
        weight: int(1, 30),
        value: int(0, 100),
      })),
    })),
  );
  for (const input of inputs) {
    const { steps, result } = buildFractionalKnapsack(input);
    const label = JSON.stringify(input);
    assert.ok(Math.abs(result.totalValue - ref(input.capacity, input.items)) < 1e-6, label);
    assert.equal(steps.at(-1).state.totalValue, result.totalValue, label);
  }
});
test("job scheduling profit matches brute force over all subsets", () => {
  const ref = (jobs) => {
    let best = 0;
    for (let m = 0; m < 1 << jobs.length; m++) {
      const pick = jobs.filter((_, i) => (m >> i) & 1);
      // feasible iff for every t at most t picked jobs have deadline <= t
      const feasible = Array.from({ length: 21 }, (_, t) => t).every(
        (t) => pick.filter((j) => j.deadline <= t).length <= t,
      );
      if (feasible) best = Math.max(best, pick.reduce((s, j) => s + j.profit, 0));
    }
    return best;
  };
  const inputs = [advancedExamples["job-scheduling"]];
  inputs.push(
    ...cases(500, ({ int }) => ({
      jobs: Array.from({ length: int(0, 8) }, (_, i) => ({
        id: `J${i}`,
        deadline: int(1, 6),
        profit: int(0, 100),
      })),
    })),
  );
  for (const input of inputs) {
    const { result } = buildJobScheduling(input);
    const label = JSON.stringify(input);
    assert.equal(result.totalProfit, ref(input.jobs), label);
    const placed = result.slots.filter(Boolean);
    assert.equal(placed.reduce((s, j) => s + j.profit, 0), result.totalProfit, label);
  }
});

// ---------- backtracking ----------
test("N-Queens solution counts and board validity", () => {
  for (const [n, count] of [[4, 2], [5, 10], [6, 4]]) {
    const { solutions } = buildNQueensSteps(n).at(-1);
    assert.equal(solutions.length, count, `n=${n}`);
    assert.equal(new Set(solutions.map(String)).size, count);
    for (const b of solutions) {
      assert.equal(b.length, n);
      for (let r = 0; r < n; r++)
        for (let s = r + 1; s < n; s++)
          assert.ok(b[r] !== b[s] && Math.abs(b[r] - b[s]) !== s - r, `n=${n} ${b}`);
    }
  }
});
test("graph coloring solutions are valid and counted like brute force", () => {
  const inputs = [{ n: 3, k: 3, edges: [[0, 1], [1, 2], [0, 2]] }];
  inputs.push(
    ...cases(600, ({ r, int }) => {
      const n = int(1, 5);
      const edges = [];
      for (let u = 0; u < n; u++)
        for (let v = u + 1; v < n; v++) if (r() < 0.5) edges.push([u, v]);
      return { n, k: int(1, 3), edges };
    }),
  );
  for (const { n, k, edges } of inputs) {
    const nodes = ids(n).map((id) => ({ id }));
    const es = edges.map(([u, v]) => ({ source: `N${u}`, target: `N${v}` }));
    const res = runGraphColoring(nodes, es, k);
    const ok = (c) => edges.every(([u, v]) => c[u] !== c[v]);
    let brute = 0;
    for (let code = 0; code < k ** n; code++) {
      const c = Array.from({ length: n }, (_, i) => 1 + (Math.floor(code / k ** i) % k));
      if (ok(c)) brute++;
    }
    const label = JSON.stringify({ n, k, edges });
    for (const s of res.solutions) assert.ok(ok(s) && s.every((x) => x >= 1 && x <= k), label);
    assert.equal(new Set(res.solutions.map(String)).size, res.solutions.length, label);
    if (res.outcome === "truncated") assert.ok(res.solutions.length < brute, label);
    else assert.equal(res.solutions.length, brute, label);
    assert.equal(res.steps.at(-1).solutionCount, res.solutions.length, label);
  }
});

// ---------- dynamic programming ----------
const randStr = ({ int }, max, alpha = "ABC") =>
  Array.from({ length: int(0, max) }, () => alpha[int(0, alpha.length - 1)]).join("");
const strPairs = (seed) => cases(seed, (g) => ({ a: randStr(g, 9), b: randStr(g, 9) }));
test("LCS length and subsequence match classic DP", () => {
  const ref = (a, b) => {
    const t = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--)
      for (let j = b.length - 1; j >= 0; j--)
        t[i][j] = a[i] === b[j] ? 1 + t[i + 1][j + 1] : Math.max(t[i + 1][j], t[i][j + 1]);
    return t[0][0];
  };
  const isSub = (s, x) => {
    let i = 0;
    for (const c of x) if (c === s[i]) i++;
    return i === s.length;
  };
  for (const input of [advancedExamples.lcs, ...strPairs(700)]) {
    const r = buildLCS(input).result;
    const label = JSON.stringify(input);
    assert.equal(r.length, ref(input.a, input.b), label);
    assert.equal(r.subsequence.length, r.length, label);
    assert.ok(isSub(r.subsequence, input.a) && isSub(r.subsequence, input.b), label);
  }
});
test("edit distance matches rolling-row DP", () => {
  const ref = (a, b) => {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  };
  for (const input of [advancedExamples["edit-distance"], ...strPairs(800)])
    assert.equal(buildEditDistance(input).result.distance, ref(input.a, input.b), JSON.stringify(input));
});
test("0/1 knapsack matches subset brute force", () => {
  const ref = (cap, items) => {
    let best = 0;
    for (let m = 0; m < 1 << items.length; m++) {
      const pick = items.filter((_, i) => (m >> i) & 1);
      const w = pick.reduce((s, it) => s + it.weight, 0);
      if (w <= cap) best = Math.max(best, pick.reduce((s, it) => s + it.value, 0));
    }
    return best;
  };
  const inputs = [advancedExamples["zero-one-knapsack"]];
  inputs.push(
    ...cases(900, ({ int }) => ({
      capacity: int(0, 20),
      items: Array.from({ length: int(0, 9) }, (_, i) => ({
        id: `I${i}`,
        weight: int(1, 12),
        value: int(0, 50),
      })),
    })),
  );
  for (const input of inputs) {
    const t = buildZeroOneKnapsack(input).result.table;
    assert.equal(t.at(-1).at(-1), ref(input.capacity, input.items), JSON.stringify(input));
  }
});
test("LIS length matches subset brute force and sequence is valid", () => {
  const ref = (v) => {
    let best = 0;
    for (let m = 0; m < 1 << v.length; m++) {
      const p = v.filter((_, i) => (m >> i) & 1);
      if (p.every((x, i) => i === 0 || p[i - 1] < x)) best = Math.max(best, p.length);
    }
    return best;
  };
  const inputs = [advancedExamples.lis];
  inputs.push(
    ...cases(1000, ({ int }) => ({
      values: Array.from({ length: int(0, 12) }, () => int(-20, 20)),
    })),
  );
  for (const input of inputs) {
    const r = buildLIS(input).result;
    const label = JSON.stringify(input);
    assert.equal(r.length, ref(input.values), label);
    assert.equal(r.sequence.length, r.length, label);
    assert.ok(r.sequence.every((x, i) => i === 0 || r.sequence[i - 1] < x), label);
  }
});

// ---------- shortest paths ----------
// Reference: Bellman-Ford from one source, then n more passes to push -Infinity downstream.
function refBF(n, edges, s) {
  const d = Array(n).fill(Infinity);
  d[s] = 0;
  for (let p = 0; p < n - 1; p++)
    for (const [u, v, w] of edges) if (d[u] + w < d[v]) d[v] = d[u] + w;
  for (let p = 0; p < n; p++)
    for (const [u, v, w] of edges) {
      if (d[u] === Infinity) continue;
      if (d[u] === -Infinity || d[u] + w < d[v]) d[v] = -Infinity;
    }
  return d;
}
const randDigraph = ({ r, int }, maxN, wlo, whi) => {
  const n = int(1, maxN);
  const edges = [];
  for (let u = 0; u < n; u++)
    for (let v = 0; v < n; v++) if (u !== v && r() < 0.35) edges.push([u, v, int(wlo, whi)]);
  return { n, edges };
};
const toInput = (n, edges) => ({
  nodes: ids(n),
  edges: edges.map(([u, v, weight]) => ({ source: `N${u}`, target: `N${v}`, weight })),
});
const digraphs = (seed) => [
  { n: 3, edges: [[0, 1, 1], [1, 2, -3], [2, 1, 1]] }, // reachable negative cycle
  { n: 4, edges: [[0, 1, 2], [2, 3, -5], [3, 2, 1]] }, // unreachable negative cycle
  ...cases(seed, (g) => randDigraph(g, 6, g.int(0, 1) ? 0 : -3, 9)),
];
const edgeTuples = (nodes, edges) =>
  edges.map((x) => [nodes.indexOf(x.source), nodes.indexOf(x.target), x.weight]);
test("Bellman-Ford distances and negative-cycle set match reference", () => {
  const ex = advancedExamples["bellman-ford"];
  const inputs = [
    ex,
    ...digraphs(1100).map((g) => ({ ...toInput(g.n, g.edges), start: "N0" })),
  ];
  for (const input of inputs) {
    const want = refBF(
      input.nodes.length,
      edgeTuples(input.nodes, input.edges),
      input.nodes.indexOf(input.start),
    );
    const res = buildBellmanFord(input).result;
    const label = JSON.stringify(input);
    assert.deepEqual(input.nodes.map((id) => res.distances[id]), want, label);
    assert.deepEqual(
      [...res.negativeCycle].sort(),
      input.nodes.filter((_, i) => want[i] === -Infinity).sort(),
      label,
    );
  }
});
test("Floyd-Warshall matches per-source Bellman-Ford reference", () => {
  const ex = advancedExamples["floyd-warshall"];
  const inputs = [ex, ...digraphs(1200).map((g) => toInput(g.n, g.edges))];
  for (const input of inputs) {
    const res = buildFloydWarshall(input).result;
    const label = JSON.stringify(input);
    const e = edgeTuples(input.nodes, input.edges);
    const want = input.nodes.map((_, s) => refBF(input.nodes.length, e, s));
    assert.deepEqual(res.distances, want, label);
    assert.equal(res.negativeCycle.length > 0, want.some((row) => row.includes(-Infinity)), label);
  }
});

// ---------- string matching ----------
const allMatches = (text, p) => {
  const out = [];
  for (let i = 0; i <= text.length; i++) if (text.startsWith(p, i)) out.push(i);
  return out;
};
const textCases = [
  advancedExamples["string-matching"],
  advancedExamples.kmp,
  { text: "", pattern: "" },
  { text: "ABC", pattern: "" },
  { text: "AAAA", pattern: "AA" },
  ...cases(1300, (g) => ({
    text: randStr(g, 30, "AB"),
    pattern: randStr(g, 4, g.int(0, 1) ? "AB" : "ABC"),
  })),
];
for (const [name, build] of [
  ["naive", buildStringMatching],
  ["Rabin-Karp", buildRabinKarp],
  ["KMP", buildKMP],
])
  test(`${name} matches every startsWith index including overlaps`, () => {
    for (const input of textCases)
      assert.deepEqual(
        build(input).result.matches,
        allMatches(input.text, input.pattern),
        JSON.stringify(input),
      );
  });
