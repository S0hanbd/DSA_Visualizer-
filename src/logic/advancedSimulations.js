import { LIMITS, validateGraph } from "./validation.js";
const requireInput = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Input must be a JSON object using the example fields.");
};

const finite = (value, name, min = 0, max = LIMITS.value) => {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    throw new Error(`${name} must be a finite number from ${min} to ${max}.`);
  return value;
};
const records = (items, name = "Items") => {
  if (!Array.isArray(items) || items.length > 12)
    throw new Error(`${name}: use at most 12 records.`);
  const ids = new Set();
  return items.map((item, i) => {
    if (!item || typeof item !== "object")
      throw new Error(`${name} must be objects.`);
    const id = item.id ?? String(i + 1);
    if (typeof id !== "string" || !id.trim() || id.length > 16 || ids.has(id))
      throw new Error(`${name} need unique IDs of 1–16 characters.`);
    ids.add(id);
    return { ...item, id, order: i };
  });
};
const recorder = () => {
  const steps = [];
  return {
    steps,
    add: (event, explanation, state, metrics = {}) =>
      steps.push({
        event,
        status: event === "complete" ? "Done" : event,
        explanation,
        state: structuredClone(state),
        metrics: { ...metrics },
        markers: {},
      }),
  };
};

/** Greedy value/weight ordering; equal ratios retain original input order. */
export function buildFractionalKnapsack(input) {
  requireInput(input);
  const capacity = finite(input.capacity, "Capacity");
  const items = records(input.items).map((item) => ({
    ...item,
    weight: finite(item.weight, "Weight", Number.EPSILON),
    value: finite(item.value, "Value"),
  }));
  const { steps, add } = recorder();
  let remaining = capacity,
    totalValue = 0,
    comparisons = 0;
  const sorted = [...items].sort((a, b) => {
    comparisons++;
    return b.value / b.weight - a.value / a.weight || a.order - b.order;
  });
  const selected = [];
  const state = () => ({
    items: sorted,
    capacity,
    remaining,
    totalValue,
    selected,
  });
  add(
    "sort",
    "Order items by descending value/weight ratio; ties keep input order.",
    state(),
    { comparisons },
  );
  for (const item of sorted) {
    if (remaining <= 0) break;
    const fraction = Math.min(1, remaining / item.weight);
    selected.push({
      id: item.id,
      fraction,
      weight: item.weight * fraction,
      value: item.value * fraction,
    });
    remaining = Math.max(0, remaining - item.weight * fraction);
    totalValue += item.value * fraction;
    add(
      "select",
      `Take ${(fraction * 100).toFixed(2)}% of ${item.id}.`,
      state(),
      { comparisons, selected: selected.length },
    );
  }
  add(
    "complete",
    `Total value ${totalValue.toFixed(2)}; unused capacity ${remaining.toFixed(2)}.`,
    state(),
    { comparisons, selected: selected.length },
  );
  return { steps, result: structuredClone(state()) };
}

/** Unit-time jobs; profit descending and input-order ties, latest free slot first. */
export function buildJobScheduling(input) {
  requireInput(input);
  const jobs = records(input.jobs, "Jobs").map((job) => {
    finite(job.profit, "Profit");
    if (
      !Number.isInteger(job.deadline) ||
      job.deadline < 1 ||
      job.deadline > 20
    )
      throw new Error("Deadlines must be integers from 1 to 20.");
    return job;
  });
  let comparisons = 0,
    totalProfit = 0;
  const sorted = [...jobs].sort((a, b) => {
    comparisons++;
    return b.profit - a.profit || a.order - b.order;
  });
  const slots = Array(
    Math.min(jobs.length, Math.max(0, ...jobs.map((j) => j.deadline))),
  ).fill(null);
  const { steps, add } = recorder();
  const state = () => ({ jobs: sorted, slots, totalProfit });
  add(
    "sort",
    "Sort unit-time jobs by descending profit; equal-profit jobs retain input order.",
    state(),
    { comparisons },
  );
  for (const job of sorted) {
    let slot = Math.min(slots.length, job.deadline) - 1;
    while (slot >= 0 && slots[slot] !== null) {
      comparisons++;
      add(
        "compare",
        `Slot ${slot + 1} is occupied for job ${job.id}.`,
        state(),
        { comparisons },
      );
      slot--;
    }
    if (slot >= 0) {
      slots[slot] = job;
      totalProfit += job.profit;
      add("assign", `Schedule ${job.id} in slot ${slot + 1}.`, state(), {
        comparisons,
      });
    } else
      add("skip", `No free slot before ${job.id}'s deadline.`, state(), {
        comparisons,
      });
  }
  add("complete", `Schedule complete. Profit ${totalProfit}.`, state(), {
    comparisons,
  });
  return { steps, result: structuredClone(state()) };
}

function directedInput(input, sourceRequired = false) {
  requireInput(input);
  if (!Array.isArray(input.nodes) || input.nodes.length > 8)
    throw new Error("Use 1–8 node IDs.");
  const nodes = input.nodes.map((id) => ({ id }));
  validateGraph(nodes, input.edges, {
    directed: true,
    ...(sourceRequired ? { startId: input.start } : {}),
  });
  if (sourceRequired && typeof input.start !== "string")
    throw new Error("Choose an existing start node.");
  if (input.edges.length > 32)
    throw new Error("Use at most 32 directed edges.");
  return { nodes, edges: input.edges.map((e) => ({ ...e })) };
}

export function buildBellmanFord(input) {
  const { nodes, edges } = directedInput(input, true),
    { steps, add } = recorder();
  const distances = Object.fromEntries(nodes.map((n) => [n.id, Infinity])),
    parents = Object.fromEntries(nodes.map((n) => [n.id, null]));
  distances[input.start] = 0;
  let relaxations = 0,
    comparisons = 0;
  const state = () => ({
    nodes: input.nodes,
    edges,
    start: input.start,
    distances,
    parents,
    negativeCycle: [],
  });
  add(
    "start",
    `Directed shortest paths from ${input.start}; unreachable distances are ∞.`,
    state(),
  );
  for (let pass = 1; pass < nodes.length; pass++) {
    let changed = false;
    for (const edge of edges) {
      comparisons++;
      add(
        "compare",
        `Pass ${pass}: inspect ${edge.source} → ${edge.target} (${edge.weight}).`,
        { ...state(), activeEdge: edge },
        { comparisons, relaxations },
      );
      if (
        Number.isFinite(distances[edge.source]) &&
        distances[edge.source] + edge.weight < distances[edge.target]
      ) {
        distances[edge.target] = distances[edge.source] + edge.weight;
        parents[edge.target] = edge.source;
        changed = true;
        relaxations++;
        add(
          "relax",
          `Update distance to ${edge.target}: ${distances[edge.target]}.`,
          state(),
          { comparisons, relaxations },
        );
      }
    }
    if (!changed) break;
  }
  const affected = new Set();
  for (const edge of edges) {
    comparisons++;
    if (
      Number.isFinite(distances[edge.source]) &&
      distances[edge.source] + edge.weight < distances[edge.target]
    )
      affected.add(edge.target);
  }
  for (let pass = 0; pass < nodes.length; pass++)
    for (const edge of edges)
      if (affected.has(edge.source)) affected.add(edge.target);
  for (const id of affected) {
    distances[id] = -Infinity;
    parents[id] = null;
  }
  const result = {
    ...state(),
    negativeCycle: [...affected],
    outcome: affected.size ? "negative-cycle" : "complete",
  };
  if (affected.size)
    add(
      "negativeCycle",
      "A reachable negative cycle makes the marked destinations unbounded (−∞).",
      result,
      { comparisons, relaxations },
    );
  add(
    "complete",
    affected.size
      ? "Reachable negative cycle detected; affected shortest paths are undefined."
      : "Shortest paths complete; unreachable cycles do not affect the source.",
    result,
    { comparisons, relaxations },
  );
  return { steps, result: structuredClone(result) };
}

export function buildFloydWarshall(input) {
  const { nodes, edges } = directedInput(input),
    n = nodes.length,
    { steps, add } = recorder();
  const ids = nodes.map((n) => n.id),
    index = new Map(ids.map((id, i) => [id, i]));
  const distances = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)),
  );
  for (const edge of edges)
    distances[index.get(edge.source)][index.get(edge.target)] = edge.weight;
  let comparisons = 0,
    writes = 0;
  const state = () => ({ nodes: ids, edges, distances, negativeCycle: [] });
  add(
    "start",
    "Initialize diagonal zeroes, directed edge weights and unreachable pairs as ∞.",
    state(),
  );
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        comparisons++;
        const candidate = distances[i][k] + distances[k][j];
        if (
          Number.isFinite(distances[i][k]) &&
          Number.isFinite(distances[k][j]) &&
          candidate < distances[i][j]
        ) {
          distances[i][j] = candidate;
          writes++;
          add(
            "relax",
            `Using ${ids[k]}, update ${ids[i]} → ${ids[j]} to ${candidate}.`,
            { ...state(), active: [i, j, k] },
            { comparisons, writes },
          );
        }
      }
  const cycle = ids.filter((_, i) => distances[i][i] < 0);
  const reachable = distances.map((row) => row.map((v) => v !== Infinity));
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (
        cycle.some(
          (id) => reachable[i][index.get(id)] && reachable[index.get(id)][j],
        )
      )
        distances[i][j] = -Infinity;
  const result = {
    ...state(),
    negativeCycle: cycle,
    outcome: cycle.length ? "negative-cycle" : "complete",
  };
  if (cycle.length)
    add(
      "negativeCycle",
      "Mark every pair reachable through a negative cycle as −∞.",
      result,
      { comparisons, writes },
    );
  add(
    "complete",
    cycle.length
      ? "All-pairs computation complete with negative-cycle-affected pairs marked."
      : "All-pairs shortest paths complete. ∞ means no path.",
    result,
    { comparisons, writes },
  );
  return { steps, result: structuredClone(result) };
}

function strings(input) {
  requireInput(input);
  if (
    typeof input.text !== "string" ||
    typeof input.pattern !== "string" ||
    input.text.length > 200 ||
    input.pattern.length > 80
  )
    throw new Error(
      "Use text up to 200 characters and a pattern up to 80 characters.",
    );
  if (
    [...(input.text + input.pattern)].some(
      (c) =>
        !["\t", "\n"].includes(c) &&
        (c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126),
    )
  )
    throw new Error(
      "This byte-oriented demonstration accepts ASCII text, tabs and newlines.",
    );
  return input;
}
export function stringHash(text) {
  let h = 0;
  for (const c of text) h = (h * 256 + c.charCodeAt(0)) % 101;
  return h;
}
function matchBuilder(input, rolling) {
  const { text, pattern } = strings(input),
    n = text.length,
    m = pattern.length,
    matches = [],
    { steps, add } = recorder();
  let comparisons = 0,
    collisions = 0;
  const state = (start = 0) => ({ text, pattern, matches, start, length: m });
  add(
    "start",
    `${rolling ? "Rabin–Karp (base 256, modulus 101)" : "Naive matching"} checks every possible position and includes overlapping matches.`,
    state(),
  );
  if (m === 0) {
    for (let i = 0; i <= n; i++) {
      matches.push(i);
      add("match", `Empty pattern matches boundary ${i}.`, state(i), {
        comparisons,
      });
    }
  } else if (m <= n) {
    let power = 1;
    for (let i = 1; i < m; i++) power = (power * 256) % 101;
    const patternHash = stringHash(pattern);
    let windowHash = stringHash(text.slice(0, m));
    for (let i = 0; i <= n - m; i++) {
      let equal = true;
      if (rolling)
        add(
          "hash",
          `Window ${i}: hash ${windowHash}; pattern hash ${patternHash}.`,
          { ...state(i), windowHash, patternHash },
          { comparisons, collisions },
        );
      if (!rolling || windowHash === patternHash) {
        for (let j = 0; j < m; j++) {
          comparisons++;
          add(
            "compare",
            `Compare text[${i + j}] with pattern[${j}].`,
            { ...state(i), active: [i + j, j] },
            { comparisons, collisions },
          );
          if (text[i + j] !== pattern[j]) {
            equal = false;
            break;
          }
        }
        if (equal) {
          matches.push(i);
          add("match", `Verified match at index ${i}.`, state(i), {
            comparisons,
            collisions,
          });
        } else if (rolling) {
          collisions++;
          add(
            "collision",
            "Equal hashes were a collision; character verification rejected the candidate.",
            state(i),
            { comparisons, collisions },
          );
        }
      }
      if (rolling && i < n - m)
        windowHash =
          ((((windowHash - text.charCodeAt(i) * power) % 101) + 101) * 256 +
            text.charCodeAt(i + m)) %
          101;
    }
  }
  const result = { ...state(), comparisons, collisions };
  add(
    "complete",
    `Complete: ${matches.length} matches at [${matches.join(", ")}].`,
    result,
    { comparisons, collisions },
  );
  return { steps, result: structuredClone(result) };
}
export const buildStringMatching = (input) => matchBuilder(input, false);
export const buildRabinKarp = (input) => matchBuilder(input, true);

const dpGrid = (rows, cols, fill = null) =>
  Array.from({ length: rows }, () => Array(cols).fill(fill));
const dpView = (rowLabels, colLabels, table, extra = {}) => ({
  kind: "dp",
  rowLabels,
  colLabels,
  table,
  active: null,
  deps: [],
  path: [],
  ...extra,
});
function dpText(value, name) {
  if (typeof value !== "string" || value.length > 20)
    throw new Error(`${name} must be a string of at most 20 characters.`);
  if ([...value].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126))
    throw new Error(`${name} must use printable ASCII characters.`);
  return value;
}

/** 0/1 knapsack over an (items + 1) x (capacity + 1) table. */
export function buildZeroOneKnapsack(input) {
  requireInput(input);
  const capacity = finite(input.capacity, "Capacity", 0, 20);
  if (!Number.isInteger(capacity))
    throw new Error("Capacity must be a whole number from 0 to 20.");
  const items = records(input.items).map((item) => {
    const weight = finite(item.weight, "Weight", 1, 20),
      value = finite(item.value, "Value");
    if (!Number.isInteger(weight))
      throw new Error("Weight must be a whole number from 1 to 20.");
    return { ...item, weight, value };
  });
  const n = items.length,
    { steps, add } = recorder();
  const table = dpGrid(n + 1, capacity + 1);
  for (let c = 0; c <= capacity; c++) table[0][c] = 0;
  for (let i = 1; i <= n; i++) table[i][0] = 0;
  const rowLabels = [
    "none",
    ...items.map((it) => `${it.id} (w${it.weight}, v${it.value})`),
  ];
  const colLabels = Array.from({ length: capacity + 1 }, (_, c) => String(c));
  const view = (extra) =>
    dpView(rowLabels, colLabels, table, { corner: "item / capacity", ...extra });
  let cells = 0;
  add(
    "start",
    "Row i, column c holds the best value using the first i items with capacity c. Row 0 and column 0 are 0.",
    view(),
    { cells },
  );
  for (let i = 1; i <= n; i++)
    for (let c = 1; c <= capacity; c++) {
      const { weight, value, id } = items[i - 1];
      cells++;
      if (weight > c) {
        table[i][c] = table[i - 1][c];
        add(
          "skip",
          `${id} (weight ${weight}) does not fit in capacity ${c}; copy ${table[i - 1][c]} from above.`,
          view({ active: [i, c], deps: [[i - 1, c]] }),
          { cells },
        );
      } else {
        const without = table[i - 1][c],
          withItem = table[i - 1][c - weight] + value;
        table[i][c] = Math.max(without, withItem);
        add(
          "take",
          `Capacity ${c}: skip ${id} = ${without}, take ${id} = ${table[i - 1][c - weight]} + ${value} = ${withItem}; keep ${table[i][c]}.`,
          view({
            active: [i, c],
            deps: [
              [i - 1, c],
              [i - 1, c - weight],
            ],
          }),
          { cells },
        );
      }
    }
  const selected = [],
    path = [];
  for (let i = n, c = capacity; i >= 1; i--) {
    path.push([i, c]);
    if (table[i][c] !== table[i - 1][c]) {
      selected.unshift(items[i - 1].id);
      c -= items[i - 1].weight;
    }
  }
  const best = table[n][capacity];
  const result = view({ path, best, selected });
  add(
    "complete",
    `Best value ${best}${selected.length ? ` using ${selected.join(", ")}` : ""}. Highlighted cells trace the chosen items.`,
    result,
    { cells },
  );
  return { steps, result: structuredClone(result) };
}

function buildStringDp(input, kind) {
  requireInput(input);
  const a = dpText(input.a, "String a"),
    b = dpText(input.b, "String b"),
    n = a.length,
    m = b.length,
    edit = kind === "edit",
    { steps, add } = recorder();
  const table = dpGrid(n + 1, m + 1);
  const rowLabels = ["ε", ...a],
    colLabels = ["ε", ...b];
  for (let i = 0; i <= n; i++) table[i][0] = edit ? i : 0;
  for (let j = 0; j <= m; j++) table[0][j] = edit ? j : 0;
  const view = (extra) =>
    dpView(rowLabels, colLabels, table, { corner: "a / b", ...extra });
  let cells = 0;
  add(
    "start",
    edit
      ? "Cell (i, j) is the edit distance between the first i characters of a and the first j of b. The first row and column are pure insertions or deletions."
      : "Cell (i, j) is the LCS length of the first i characters of a and the first j of b. The first row and column are 0.",
    view(),
    { cells },
  );
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++) {
      cells++;
      if (a[i - 1] === b[j - 1]) {
        table[i][j] = edit ? table[i - 1][j - 1] : table[i - 1][j - 1] + 1;
        add(
          "match",
          `a[${i - 1}] = b[${j - 1}] = "${a[i - 1]}"; ${edit ? "no edit needed, copy" : "extend"} the diagonal value ${table[i - 1][j - 1]}.`,
          view({ active: [i, j], deps: [[i - 1, j - 1]] }),
          { cells },
        );
      } else if (edit) {
        const up = table[i - 1][j],
          left = table[i][j - 1],
          diagonal = table[i - 1][j - 1];
        table[i][j] = 1 + Math.min(up, left, diagonal);
        add(
          "edit",
          `"${a[i - 1]}" ≠ "${b[j - 1]}"; 1 + min(delete ${up}, insert ${left}, replace ${diagonal}) = ${table[i][j]}.`,
          view({
            active: [i, j],
            deps: [
              [i - 1, j],
              [i, j - 1],
              [i - 1, j - 1],
            ],
          }),
          { cells },
        );
      } else {
        table[i][j] = Math.max(table[i - 1][j], table[i][j - 1]);
        add(
          "skip",
          `"${a[i - 1]}" ≠ "${b[j - 1]}"; take the larger of above (${table[i - 1][j]}) and left (${table[i][j - 1]}).`,
          view({
            active: [i, j],
            deps: [
              [i - 1, j],
              [i, j - 1],
            ],
          }),
          { cells },
        );
      }
    }
  const path = [[n, m]];
  let subsequence = "";
  for (let i = n, j = m; i > 0 || j > 0; ) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      subsequence = a[i - 1] + subsequence;
      i--;
      j--;
    } else if (edit) {
      if (i > 0 && j > 0 && table[i][j] === table[i - 1][j - 1] + 1) {
        i--;
        j--;
      } else if (i > 0 && table[i][j] === table[i - 1][j] + 1) i--;
      else j--;
    } else if (j === 0 || (i > 0 && table[i - 1][j] >= table[i][j - 1])) i--;
    else j--;
    path.push([i, j]);
  }
  const value = table[n][m];
  const result = view({
    path,
    ...(edit ? { distance: value } : { length: value, subsequence }),
  });
  add(
    "complete",
    edit
      ? `Edit distance is ${value}. Highlighted cells trace one optimal edit script.`
      : `LCS length is ${value}${subsequence ? ` ("${subsequence}")` : ""}. Highlighted cells trace one optimal subsequence.`,
    result,
    { cells },
  );
  return { steps, result: structuredClone(result) };
}
export const buildLCS = (input) => buildStringDp(input, "lcs");
export const buildEditDistance = (input) => buildStringDp(input, "edit");

/** Quadratic O(n^2) longest strictly increasing subsequence. */
export function buildLIS(input) {
  requireInput(input);
  const values = input.values;
  if (
    !Array.isArray(values) ||
    values.length > 20 ||
    values.some((v) => !Number.isInteger(v) || Math.abs(v) > LIMITS.value)
  )
    throw new Error(
      `Values must be at most 20 integers between -${LIMITS.value} and ${LIMITS.value}.`,
    );
  const n = values.length,
    dp = Array(n).fill(1),
    parent = Array(n).fill(-1),
    { steps, add } = recorder();
  let comparisons = 0;
  const state = (extra) => ({
    values,
    dp,
    parent,
    active: null,
    compared: null,
    path: [],
    ...extra,
  });
  add(
    "start",
    "dp[i] is the length of the longest increasing subsequence ending at index i. Every element alone has length 1.",
    state(),
    { comparisons },
  );
  for (let i = 0; i < n; i++)
    for (let j = 0; j < i; j++) {
      comparisons++;
      const smaller = values[j] < values[i];
      if (smaller && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1;
        parent[i] = j;
        add(
          "extend",
          `${values[j]} < ${values[i]}: extend the sequence ending at index ${j}; dp[${i}] = ${dp[i]}.`,
          state({ active: i, compared: j }),
          { comparisons },
        );
      } else
        add(
          "compare",
          smaller
            ? `${values[j]} < ${values[i]}, but dp[${j}] + 1 does not beat dp[${i}] = ${dp[i]}.`
            : `${values[j]} is not smaller than ${values[i]}; it cannot precede it.`,
          state({ active: i, compared: j }),
          { comparisons },
        );
    }
  let end = -1;
  for (let i = 0; i < n; i++) if (end < 0 || dp[i] > dp[end]) end = i;
  const path = [];
  for (let i = end; i >= 0; i = parent[i]) path.unshift(i);
  const length = n ? dp[end] : 0,
    sequence = path.map((i) => values[i]);
  const result = state({ path, length, sequence });
  add(
    "complete",
    `Longest increasing subsequence has length ${length}${length ? `: [${sequence.join(", ")}]` : ""}.`,
    result,
    { comparisons },
  );
  return { steps, result: structuredClone(result) };
}

/** Knuth-Morris-Pratt: failure (LPS) table, then a text scan that never moves backwards. */
export function buildKMP(input) {
  const { text, pattern } = strings(input),
    n = text.length,
    m = pattern.length,
    matches = [],
    lps = Array(m).fill(null),
    { steps, add } = recorder();
  let comparisons = 0;
  const state = (extra) => ({
    text,
    pattern,
    matches,
    lps,
    start: 0,
    length: m,
    phase: "search",
    active: null,
    ...extra,
  });
  add(
    "start",
    "KMP first builds the LPS table: for each pattern prefix, the longest proper prefix that is also a suffix. It then scans the text without moving backwards.",
    state({ phase: "lps", length: 0 }),
  );
  if (m === 0) {
    for (let i = 0; i <= n; i++) {
      matches.push(i);
      add("match", `Empty pattern matches boundary ${i}.`, state({ start: i }), {
        comparisons,
      });
    }
  } else {
    lps[0] = 0;
    for (let i = 1, k = 0; i < m; i++) {
      while (k > 0 && pattern[i] !== pattern[k]) k = lps[k - 1];
      if (pattern[i] === pattern[k]) k++;
      lps[i] = k;
      add(
        "lps",
        `lps[${i}] = ${k}: the prefix "${pattern.slice(0, i + 1)}" has a border of length ${k}.`,
        state({ phase: "lps", length: 0, active: [null, i] }),
        { comparisons },
      );
    }
    for (let i = 0, j = 0; i < n; i++) {
      for (;;) {
        comparisons++;
        const equal = text[i] === pattern[j];
        add(
          "compare",
          `Compare text[${i}] "${text[i]}" with pattern[${j}] "${pattern[j]}": ${equal ? "equal" : "different"}.`,
          state({ start: i - j, active: [i, j] }),
          { comparisons },
        );
        if (equal) {
          j++;
          break;
        }
        if (j === 0) break;
        const next = lps[j - 1];
        add(
          "fallback",
          `Mismatch after ${j} matched characters; fall back to lps[${j - 1}] = ${next} instead of re-reading the text.`,
          state({ start: i - next, active: [i, next] }),
          { comparisons },
        );
        j = next;
      }
      if (j === m) {
        matches.push(i - m + 1);
        add(
          "match",
          `Full match at index ${i - m + 1}; continue from lps[${m - 1}] = ${lps[m - 1]} to allow overlaps.`,
          state({ start: i - m + 1, active: [i, m - 1] }),
          { comparisons },
        );
        j = lps[m - 1];
      }
    }
  }
  const result = state({ comparisons, start: 0, length: 0 });
  add(
    "complete",
    `Complete: ${matches.length} matches at [${matches.join(", ")}].`,
    result,
    { comparisons },
  );
  return { steps, result: structuredClone(result) };
}

export const advancedBuilders = {
  "fractional-knapsack": buildFractionalKnapsack,
  "job-scheduling": buildJobScheduling,
  "bellman-ford": buildBellmanFord,
  "floyd-warshall": buildFloydWarshall,
  "string-matching": buildStringMatching,
  "rabin-karp": buildRabinKarp,
  "zero-one-knapsack": buildZeroOneKnapsack,
  lcs: buildLCS,
  "edit-distance": buildEditDistance,
  lis: buildLIS,
  kmp: buildKMP,
};
export const advancedExamples = {
  "fractional-knapsack": {
    capacity: 50,
    items: [
      { id: "A", weight: 10, value: 60 },
      { id: "B", weight: 20, value: 100 },
      { id: "C", weight: 30, value: 120 },
    ],
  },
  "job-scheduling": {
    jobs: [
      { id: "A", deadline: 2, profit: 100 },
      { id: "B", deadline: 1, profit: 19 },
      { id: "C", deadline: 2, profit: 27 },
      { id: "D", deadline: 1, profit: 25 },
      { id: "E", deadline: 3, profit: 15 },
    ],
  },
  "bellman-ford": {
    nodes: ["A", "B", "C", "D"],
    start: "A",
    edges: [
      { source: "A", target: "B", weight: 4 },
      { source: "A", target: "C", weight: 5 },
      { source: "B", target: "C", weight: -2 },
    ],
  },
  "floyd-warshall": {
    nodes: ["A", "B", "C"],
    edges: [
      { source: "A", target: "B", weight: 3 },
      { source: "B", target: "C", weight: -1 },
    ],
  },
  "string-matching": { text: "ABABABA", pattern: "ABA" },
  "rabin-karp": { text: "ABABABA", pattern: "ABA" },
  "zero-one-knapsack": {
    capacity: 7,
    items: [
      { id: "A", weight: 1, value: 1 },
      { id: "B", weight: 3, value: 4 },
      { id: "C", weight: 4, value: 5 },
      { id: "D", weight: 5, value: 7 },
    ],
  },
  lcs: { a: "ABCBDAB", b: "BDCABA" },
  "edit-distance": { a: "kitten", b: "sitting" },
  lis: { values: [10, 9, 2, 5, 3, 7, 101, 18] },
  kmp: { text: "ABABDABABABC", pattern: "ABABC" },
};
