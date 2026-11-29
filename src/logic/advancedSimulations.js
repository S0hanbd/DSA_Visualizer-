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

const num = (v) =>
  v === Infinity ? "∞" : v === -Infinity ? "-∞" : String(Number(v.toFixed(2)));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const share = (take, whole) =>
  Number.isInteger(take) && Number.isInteger(whole)
    ? `${take / gcd(take, whole)}/${whole / gcd(take, whole)}`
    : `${num((take / whole) * 100)}%`;
const names = (list) =>
  list.length < 2
    ? list.join("")
    : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;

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
  const state = (looking = [], finished = false, summary) => ({
    items: sorted,
    capacity,
    remaining,
    totalValue,
    selected,
    marks: {
      looking,
      changing: selected.filter((s) => s.fraction < 1).map((s) => s.id),
      done: selected.filter((s) => s.fraction === 1).map((s) => s.id),
      crossed: finished
        ? sorted
            .filter((i) => !selected.some((s) => s.id === i.id))
            .map((i) => i.id)
        : [],
    },
    ...(summary ? { summary } : {}),
  });
  add(
    "sort",
    "Sort the items by value per kg, best first. Ties keep the input order.",
    state(),
    { comparisons },
  );
  for (const item of sorted) {
    if (remaining <= 0) break;
    const fraction = Math.min(1, remaining / item.weight),
      take = item.weight * fraction,
      ratio = (item.value / item.weight).toFixed(1);
    selected.push({
      id: item.id,
      fraction,
      weight: take,
      value: item.value * fraction,
    });
    remaining = Math.max(0, remaining - take);
    totalValue += item.value * fraction;
    add(
      "select",
      `${item.id} has the best value per kg left (${ratio}). ${
        fraction === 1
          ? `It fits, so take all ${num(item.weight)} kg.`
          : `Only ${num(take)} kg fit, so take ${num(take)} of its ${num(item.weight)} kg.`
      }`,
      state([item.id]),
      { comparisons, selected: selected.length },
    );
  }
  const taken = selected.map((s) =>
    s.fraction === 1
      ? s.id
      : `${share(s.weight, sorted.find((i) => i.id === s.id).weight)} of ${s.id}`,
  );
  const summary = `Total value ${num(totalValue)}: ${taken.length ? names(taken) : "nothing fits"}`;
  add(
    "complete",
    `${summary}. Unused capacity: ${num(remaining)} kg.`,
    state([], true, summary),
    { comparisons, selected: selected.length },
  );
  return { steps, result: structuredClone(state([], true, summary)) };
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
  const rejected = [];
  const { steps, add } = recorder();
  // Slot keys are "s<n>" (1-based) so empty slots can be marked too.
  const state = (looking = [], changing = [], summary) => ({
    jobs: sorted,
    slots,
    totalProfit,
    marks: {
      looking,
      changing,
      done: [
        ...slots.filter(Boolean).map((j) => j.id),
        ...slots.flatMap((j, i) => (j ? [`s${i + 1}`] : [])),
      ],
      crossed: [...rejected],
    },
    ...(summary ? { summary } : {}),
  });
  add(
    "sort",
    "Sort the jobs by profit, best first. Ties keep the input order.",
    state(),
    { comparisons },
  );
  for (const job of sorted) {
    let slot = Math.min(slots.length, job.deadline) - 1;
    while (slot >= 0 && slots[slot] !== null) {
      comparisons++;
      add(
        "compare",
        `Job ${job.id} (profit ${job.profit}) wants slot ${slot + 1} or earlier. Slot ${slot + 1} is taken by ${slots[slot].id}, ${slot > 0 ? `so try slot ${slot}` : "and no earlier slot is left"}.`,
        state([job.id, `s${slot + 1}`]),
        { comparisons },
      );
      slot--;
    }
    if (slot >= 0) {
      slots[slot] = job;
      totalProfit += job.profit;
      add(
        "assign",
        `Slot ${slot + 1} is free. Put job ${job.id} there for ${job.profit} profit.`,
        state([job.id], [`s${slot + 1}`]),
        { comparisons },
      );
    } else {
      rejected.push(job.id);
      add(
        "skip",
        `No free slot at or before day ${job.deadline}. Reject job ${job.id}.`,
        state([job.id]),
        { comparisons },
      );
    }
  }
  const summary = `Total profit ${totalProfit}: ${slots.map((j, i) => `slot ${i + 1} ${j ? j.id : "empty"}`).join(", ")}`;
  add("complete", `${summary}.`, state([], [], summary), { comparisons });
  return { steps, result: structuredClone(state([], [], summary)) };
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
  const ids = nodes.map((n) => n.id),
    col = (id) => ids.indexOf(id);
  // One row per round (row 0 is the start); each round copies the row before it.
  const table = [ids.map((id) => distances[id])],
    rowLabels = ["Start"];
  let relaxations = 0,
    comparisons = 0;
  const state = (marks = {}, summary) => ({
    nodes: input.nodes,
    edges,
    start: input.start,
    distances,
    parents,
    negativeCycle: [],
    table,
    rowLabels,
    marks: { looking: [], changing: [], deps: [], crossed: [], ...marks },
    ...(summary ? { summary } : {}),
  });
  add(
    "start",
    `${input.start} starts at 0. Every other node starts at ∞, which means not reached yet.`,
    state(),
  );
  for (let pass = 1; pass < nodes.length; pass++) {
    let changed = false;
    table.push([...table.at(-1)]);
    rowLabels.push(`Round ${pass}`);
    for (const edge of edges) {
      comparisons++;
      const to = `${pass},${col(edge.target)}`,
        from = `${pass},${col(edge.source)}`,
        known = Number.isFinite(distances[edge.source]),
        via = distances[edge.source] + edge.weight;
      add(
        "compare",
        `Round ${pass}: edge ${edge.source} to ${edge.target}, weight ${edge.weight}. ${
          known
            ? `${edge.source} is ${num(distances[edge.source])}, so ${edge.target} could be ${num(via)}. It is ${num(distances[edge.target])} now.`
            : `${edge.source} is still ∞, so there is nothing to try.`
        }`,
        { ...state({ looking: [to], deps: [from] }), activeEdge: edge },
        { comparisons, relaxations },
      );
      if (known && via < distances[edge.target]) {
        distances[edge.target] = via;
        parents[edge.target] = edge.source;
        table[pass][col(edge.target)] = via;
        changed = true;
        relaxations++;
        add(
          "relax",
          `${num(via)} is less than the old distance, so ${edge.target} becomes ${num(via)} through ${edge.source}.`,
          state({ changing: [to], deps: [from] }),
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
  const summary = affected.size
    ? "Negative cycle found"
    : `Distances from ${input.start}: ${ids.map((id) => `${id} ${num(distances[id])}`).join(", ")}`;
  const result = {
    ...state({}, summary),
    negativeCycle: [...affected],
    outcome: affected.size ? "negative-cycle" : "complete",
  };
  if (affected.size) {
    table.push(ids.map((id) => distances[id]));
    rowLabels.push("Check");
    const bad = [...affected].map((id) => `${table.length - 1},${col(id)}`);
    add(
      "negativeCycle",
      `One more round still improves ${names([...affected])}. That means a negative cycle, so those distances are -∞.`,
      state({ crossed: bad }),
      { comparisons, relaxations },
    );
  }
  add(
    "complete",
    affected.size
      ? `Negative cycle found. Shortest paths to ${names([...affected])} are undefined.`
      : `${summary}.`,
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
  const state = (marks = {}, summary) => ({
    nodes: ids,
    edges,
    distances,
    negativeCycle: [],
    marks: {
      looking: [],
      changing: [],
      deps: [],
      ring: [],
      crossed: [],
      ...marks,
    },
    ...(summary ? { summary } : {}),
  });
  add(
    "start",
    "The matrix starts with 0 on the diagonal, the edge weights, and ∞ where there is no edge.",
    state(),
  );
  for (let k = 0; k < n; k++) {
    // Row k and column k are the only cells that feed updates in this round.
    const ring = ids.flatMap((_, x) => [`${k},${x}`, `${x},${k}`]);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const ik = distances[i][k],
          kj = distances[k][j];
        // Only compare cells where both halves are known, so every step teaches something.
        if (!Number.isFinite(ik) || !Number.isFinite(kj)) continue;
        comparisons++;
        const candidate = ik + kj,
          cell = `${i},${j}`,
          marks = { looking: [cell], deps: [`${i},${k}`, `${k},${j}`], ring };
        const sum = `Through ${ids[k]}: ${ids[i]} to ${ids[k]} is ${num(ik)} and ${ids[k]} to ${ids[j]} is ${num(kj)}, so ${num(candidate)}.`;
        if (candidate < distances[i][j]) {
          const old = distances[i][j];
          distances[i][j] = candidate;
          writes++;
          add(
            "relax",
            `${sum} That beats ${num(old)}, so update ${ids[i]} to ${ids[j]}.`,
            { ...state({ ...marks, changing: [cell] }), active: [i, j, k] },
            { comparisons, writes },
          );
        } else
          add(
            "relax",
            `${sum} Not better than ${num(distances[i][j])}, so keep it.`,
            { ...state(marks), active: [i, j, k] },
            { comparisons, writes },
          );
      }
  }
  const cycle = ids.filter((_, i) => distances[i][i] < 0);
  const reachable = distances.map((row) => row.map((v) => v !== Infinity));
  const crossed = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (
        cycle.some(
          (id) => reachable[i][index.get(id)] && reachable[index.get(id)][j],
        )
      ) {
        distances[i][j] = -Infinity;
        crossed.push(`${i},${j}`);
      }
  const summary = cycle.length
    ? `Negative cycle found through ${names(cycle)}`
    : "Final matrix: shortest distance between every pair, ∞ where there is no path";
  const result = {
    ...state({}, summary),
    negativeCycle: cycle,
    outcome: cycle.length ? "negative-cycle" : "complete",
  };
  if (cycle.length)
    add(
      "negativeCycle",
      `${names(cycle)} can reach itself with a negative total. Every pair that passes through it becomes -∞.`,
      state({ crossed }),
      { comparisons, writes },
    );
  add("complete", `${summary}.`, result, { comparisons, writes });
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
    collisions = 0,
    hashComparisons = 0,
    windowHash = null,
    patternHash = null,
    power = 1,
    slide = null;
  const D = 256,
    Q = 101,
    ch = (c) => (c === " " ? "space" : c);
  // matched = characters of the current window already known equal; mismatch/confirmed flag one event each.
  const state = (start = 0, extra = {}) => ({
    text,
    pattern,
    matches,
    start,
    length: m,
    active: null,
    matched: 0,
    mismatch: false,
    confirmed: false,
    ...(rolling ? { windowHash, patternHash, d: D, q: Q, power, slide } : {}),
    ...extra,
  });
  const metrics = () =>
    rolling ? { comparisons, hashComparisons, collisions } : { comparisons };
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
    for (let i = 1; i < m; i++) power = (power * D) % Q;
    patternHash = stringHash(pattern);
    windowHash = stringHash(text.slice(0, m));
    for (let i = 0; i <= n - m; i++) {
      let equal = true;
      if (rolling) {
        hashComparisons++;
        add(
          "hash",
          `Window ${i}: window hash ${windowHash}, pattern hash ${patternHash}. ${windowHash === patternHash ? "They are equal, so check the characters." : "They differ, so skip this window."}`,
          state(i),
          metrics(),
        );
      }
      if (!rolling || windowHash === patternHash) {
        for (let j = 0; j < m; j++) {
          comparisons++;
          const same = text[i + j] === pattern[j],
            pair = `text[${i + j}] ${ch(text[i + j])} with pattern[${j}] ${ch(pattern[j])}`;
          add(
            "compare",
            `Compare ${pair}.${same ? " They match, so move to the next character." : ""}`,
            state(i, { active: [i + j, j], matched: j }),
            metrics(),
          );
          if (!same) {
            equal = false;
            add(
              "mismatch",
              `text[${i + j}] ${ch(text[i + j])} and pattern[${j}] ${ch(pattern[j])} differ, so window ${i} is not a match.`,
              state(i, { active: [i + j, j], matched: j, mismatch: true }),
              metrics(),
            );
            break;
          }
        }
        if (equal) {
          matches.push(i);
          add(
            "match",
            `Verified match at index ${i}. All ${m} characters are equal.`,
            state(i, { matched: m, confirmed: true }),
            metrics(),
          );
        } else if (rolling) {
          collisions++;
          add(
            "collision",
            "The hashes were equal but the characters differ. This is a hash collision, so the window is rejected.",
            state(i),
            metrics(),
          );
        }
      }
      if (i < n - m) {
        if (rolling) {
          const before = windowHash;
          windowHash =
            ((((windowHash - text.charCodeAt(i) * power) % Q) + Q) * D +
              text.charCodeAt(i + m)) %
            Q;
          slide = {
            from: i,
            before,
            out: text.charCodeAt(i),
            outChar: text[i],
            inc: text.charCodeAt(i + m),
            incChar: text[i + m],
            after: windowHash,
          };
        }
        add(
          "slide",
          rolling
            ? `Slide the pattern from index ${i} to ${i + 1}. Drop ${ch(text[i])}, add ${ch(text[i + m])}. The new window hash is ${windowHash}.`
            : `Slide the pattern from index ${i} to ${i + 1}.`,
          state(i + 1),
          metrics(),
        );
      }
    }
  }
  const result = {
    ...state(),
    comparisons,
    collisions,
    hashComparisons,
  };
  add(
    "complete",
    `Complete: ${matches.length} matches at [${matches.join(", ")}].`,
    result,
    metrics(),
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
    dpView(rowLabels, colLabels, table, {
      corner: "item / capacity",
      ...extra,
    });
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
  for (let i = n, j = m; i > 0 || j > 0;) {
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
    matched: 0,
    mismatch: false,
    confirmed: false,
    lpsUsed: null,
    ...extra,
  });
  const ch = (c) => (c === " " ? "space" : c);
  add(
    "start",
    "KMP first builds the LPS table: for each pattern prefix, the longest proper prefix that is also a suffix. It then scans the text without moving backwards.",
    state({ phase: "lps", length: 0 }),
  );
  if (m === 0) {
    for (let i = 0; i <= n; i++) {
      matches.push(i);
      add(
        "match",
        `Empty pattern matches boundary ${i}.`,
        state({ start: i }),
        {
          comparisons,
        },
      );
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
          `Compare text[${i}] ${ch(text[i])} with pattern[${j}] ${ch(pattern[j])}.${equal ? " They match, so move to the next character." : ""}`,
          state({ start: i - j, active: [i, j], matched: j }),
          { comparisons },
        );
        if (equal) {
          j++;
          break;
        }
        add(
          "mismatch",
          `text[${i}] ${ch(text[i])} and pattern[${j}] ${ch(pattern[j])} differ.`,
          state({ start: i - j, active: [i, j], matched: j, mismatch: true }),
          { comparisons },
        );
        if (j === 0) {
          if (i < n - 1)
            add(
              "slide",
              `Nothing has matched yet, so slide the pattern past text[${i}] to index ${i + 1}.`,
              state({ start: i + 1 }),
              { comparisons },
            );
          break;
        }
        const next = lps[j - 1];
        add(
          "fallback",
          `${j} characters matched. lps[${j - 1}] = ${next}, so slide the pattern to index ${i - next} and keep ${next} matched without re-reading the text.`,
          state({ start: i - next, matched: next, lpsUsed: j - 1 }),
          { comparisons },
        );
        j = next;
      }
      if (j === m) {
        matches.push(i - m + 1);
        add(
          "match",
          `Full match at index ${i - m + 1}. All ${m} characters are equal.`,
          state({
            start: i - m + 1,
            active: [i, m - 1],
            matched: m,
            confirmed: true,
          }),
          { comparisons },
        );
        j = lps[m - 1];
        if (i < n - 1)
          add(
            "fallback",
            `To find overlapping matches, slide the pattern to index ${i + 1 - j}. lps[${m - 1}] = ${j} characters stay matched.`,
            state({ start: i + 1 - j, matched: j, lpsUsed: m - 1 }),
            { comparisons },
          );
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
  "string-matching": { text: "ABABDABABABC", pattern: "ABABC" },
  "rabin-karp": { text: "ABABDABABABC", pattern: "ABABC" },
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
