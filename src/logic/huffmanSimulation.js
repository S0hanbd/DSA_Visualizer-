// Trace and layout for the Huffman lecture.
// "// @name" in the code marks the line highlighted for a step's `event`.

export const huffmanCode = `struct Node { char symbol; int weight; Node *left, *right; };
struct Heavier {
    bool operator()(Node* a, Node* b) const { return a->weight > b->weight; }
};

void assign(Node* node, string code, map<char,string>& codes) {
    if (!node->left) {
        codes[node->symbol] = code;            // @code
        return;
    }
    assign(node->left, code + "0", codes);     // @label
    assign(node->right, code + "1", codes);
}

map<char,string> huffman(const string& text) {
    map<char,int> count;
    for (char c : text) count[c]++;            // @count
    priority_queue<Node*, vector<Node*>, Heavier> heap;
    for (auto [symbol, weight] : count)
        heap.push(new Node{symbol, weight, nullptr, nullptr});  // @queue
    while (heap.size() > 1) {
        Node* a = heap.top(); heap.pop();      // @pick
        Node* b = heap.top(); heap.pop();
        Node* both = new Node{0, a->weight + b->weight, a, b};  // @merge
        heap.push(both);                       // @insert
    }
    map<char,string> codes;
    assign(heap.top(), "", codes);             // @root
    return codes;
}

string encode(const string& text, map<char,string>& codes) {
    string bits;
    for (char c : text) bits += codes[c];      // @encode
    return bits;
}`;

// `plan` is the order the slides join trees in. It only settles ties between
// equal weights; each pair must still be the two smallest.
export const huffmanExamples = {
  apple: {
    label: "apple pie",
    text: "apple pie",
    plan: ["a+l", "i+ ", "al+i ", "e+p"],
  },
  letters: {
    label: "8 letters",
    weights: "A:22, B:5, C:11, D:19, E:2, F:11, G:25, H:5",
    plan: ["E+B", "H+EB", "F+C", "HEB+D", "A+FC", "G+HEBD"],
  },
  five: {
    label: "5 weights",
    weights: "1, 2, 3, 3, 4",
    plan: ["A+B", "AB+C", "D+E"],
  },
};

export const MAX_SYMBOLS = 10;
export const MAX_TEXT = 24;

export const symbolName = (symbol) => (symbol === " " ? "space" : symbol);

export function parseText(text) {
  if (text.length > MAX_TEXT)
    throw new Error(`Use at most ${MAX_TEXT} characters.`);
  if (!/^[\x20-\x7e]*$/.test(text))
    throw new Error("Use plain English letters, numbers and symbols.");
  const distinct = new Set(text).size;
  if (distinct < 2) throw new Error("Use at least 2 different characters.");
  if (distinct > MAX_SYMBOLS)
    throw new Error(`Use at most ${MAX_SYMBOLS} different characters.`);
  return text;
}

/** "A:22, B:5" or plain "1, 2, 3" (letters are then added). */
export function parseWeights(input) {
  const parts = input.split(",").map((part) => part.trim());
  if (parts.length < 2 || parts.length > MAX_SYMBOLS)
    throw new Error(
      `Enter 2 to ${MAX_SYMBOLS} weights, separated by commas.`,
    );
  const items = parts.map((part, i) => {
    const match = /^(?:([A-Za-z0-9])\s*:\s*)?(\d{1,3})$/.exec(part);
    if (!match || Number(match[2]) < 1)
      throw new Error(`"${part}" is not a weight from 1 to 999, like A:22.`);
    return {
      symbol: match[1] ?? String.fromCharCode(65 + i),
      weight: Number(match[2]),
    };
  });
  if (new Set(items.map((item) => item.symbol)).size !== items.length)
    throw new Error("Each letter may appear once.");
  return items;
}

export function buildHuffman({ text, weights, plan = [] }) {
  const items = text
    ? [...new Set(text)].map((symbol) => ({
        symbol,
        weight: [...text].filter((c) => c === symbol).length,
      }))
    : parseWeights(weights);

  const nodes = {};
  for (const { symbol, weight } of items)
    nodes[symbol] = { id: symbol, symbol, weight };

  const steps = [];
  let forest = [];
  let codes = {};
  let labelled = false;
  const state = (event, phase, status, explanation, extra = {}) =>
    steps.push({
      event,
      phase,
      status,
      explanation,
      forest: [...forest],
      codes: { ...codes },
      labelled,
      picked: [],
      fresh: null,
      path: [],
      counts: null,
      charIndex: null,
      encoded: 0,
      compare: false,
      ...extra,
    });

  if (text) {
    const counts = {};
    state(
      "start",
      "count",
      "Ready",
      `We want to store "${text}" using as few 0s and 1s as possible. First, count how often each character appears.`,
      { counts: {} },
    );
    [...text].forEach((symbol, i) => {
      counts[symbol] = (counts[symbol] ?? 0) + 1;
      if (counts[symbol] === 1) forest.push(symbol);
      state(
        "count",
        "count",
        "Count",
        counts[symbol] === 1
          ? `"${symbolName(symbol)}" is new. Give it a box with count 1.`
          : `"${symbolName(symbol)}" again. Its count goes up to ${counts[symbol]}.`,
        { counts: { ...counts }, charIndex: i, fresh: symbol },
      );
    });
  } else {
    forest = items.map((item) => item.symbol);
  }

  // Stable sort: equal weights keep their order.
  forest.sort((a, b) => nodes[a].weight - nodes[b].weight);
  state(
    "queue",
    "build",
    "Line them up",
    "Line the boxes up from smallest to largest. This line is the priority queue (min-heap).",
  );

  let round = 0;
  while (forest.length > 1) {
    let pair = forest.slice(0, 2);
    const planned = plan[round]?.split("+");
    if (planned?.every((id) => forest.includes(id))) {
      const weight = (list) =>
        list.reduce((sum, id) => sum + nodes[id].weight, 0);
      if (weight(planned) === weight(pair)) pair = planned;
    }
    const [left, right] = pair;
    const rest = forest.filter((id) => id !== left && id !== right);
    forest = [left, right, ...rest];
    const a = nodes[left].weight;
    const b = nodes[right].weight;
    state(
      "pick",
      "build",
      "Pick the two smallest",
      `The two smallest are ${a} and ${b}.`,
      { picked: [left, right] },
    );
    const id = left + right;
    nodes[id] = { id, weight: a + b, left, right };
    forest = [id, ...rest];
    state(
      "merge",
      "build",
      "Join them",
      `Join them under a new circle: ${a} + ${b} = ${a + b}. The first goes on the left, the second on the right.`,
      { fresh: id },
    );
    // Goes behind every tree that is not heavier.
    let at = rest.findIndex((other) => nodes[other].weight > a + b);
    if (at < 0) at = rest.length;
    if (at > 0) {
      forest = [...rest.slice(0, at), id, ...rest.slice(at)];
      state(
        "insert",
        "build",
        "Back in line",
        `Put the new ${a + b} back in line, so the line stays smallest to largest.`,
        { fresh: id },
      );
    }
    round++;
  }

  const root = forest[0];
  state(
    "root",
    "build",
    "Tree complete",
    `Only one tree is left. Its top circle, ${nodes[root].weight}, is the root.`,
    { fresh: root },
  );
  labelled = true;
  state(
    "label",
    "codes",
    "Label the branches",
    "Write 0 on every left branch and 1 on every right branch.",
  );

  const paths = {};
  const walk = (id, trail, code) => {
    const node = nodes[id];
    const path = [...trail, id];
    if (!node.left) {
      paths[id] = { path, code };
      return;
    }
    walk(node.left, path, code + "0");
    walk(node.right, path, code + "1");
  };
  walk(root, [], "");

  const finalCodes = {};
  for (const { symbol } of items) {
    const { path, code } = paths[symbol];
    codes = { ...codes, [symbol]: code };
    finalCodes[symbol] = code;
    state(
      "code",
      "codes",
      "Read a code",
      `Walk from the top down to "${symbolName(symbol)}". The branches read ${[...code].join(", ")}, so its code is ${code}.`,
      { path, fresh: symbol },
    );
  }

  const message = text ? [...text] : [];
  message.forEach((symbol, i) =>
    state(
      "encode",
      "encode",
      "Write the message",
      `"${symbolName(symbol)}" becomes ${finalCodes[symbol]}.`,
      {
        path: paths[symbol].path,
        charIndex: i,
        encoded: i + 1,
      },
    ),
  );

  const total = text ? text.length : items.reduce((n, x) => n + x.weight, 0);
  const huffmanBits = items.reduce(
    (n, x) => n + x.weight * finalCodes[x.symbol].length,
    0,
  );
  const fixedWidth = Math.ceil(Math.log2(items.length));
  const sizes = [
    { label: "ASCII", width: 8, bits: total * 8 },
    { label: "Fixed length", width: fixedWidth, bits: total * fixedWidth },
    { label: "Huffman", width: null, bits: huffmanBits },
  ];
  state(
    "done",
    "compare",
    "Compare",
    text
      ? `Huffman needs ${huffmanBits} bits. ASCII needs ${sizes[0].bits} and a fixed-length code needs ${sizes[1].bits}. Common characters got short codes.`
      : `Weighted path length P = ${huffmanBits}: each weight times how deep it sits, added up. No other tree for these weights gives a smaller total.`,
    { compare: true, encoded: message.length },
  );

  const alphabet = items.map((item) => item.symbol);
  return {
    steps,
    nodes,
    items,
    root,
    sizes,
    finalCodes,
    fixedCodes: Object.fromEntries(
      alphabet.map((symbol, i) => [
        symbol,
        i.toString(2).padStart(fixedWidth, "0"),
      ]),
    ),
    pathLength: huffmanBits,
  };
}

export const SLOT = 56;
const GAP = 18;
const LEVEL = 76;
const PAD = 32;

const depthOf = (nodes, id) =>
  nodes[id].left
    ? 1 +
      Math.max(depthOf(nodes, nodes[id].left), depthOf(nodes, nodes[id].right))
    : 0;

/** Canvas big enough for every step, so the drawing never changes scale. */
export function canvasSize(nodes, root, leaves) {
  return {
    width: PAD * 2 + leaves * SLOT + (leaves - 1) * GAP,
    height: PAD * 2 + depthOf(nodes, root) * LEVEL,
  };
}

/** Trees side by side in line order, roots on top, centred on the canvas. */
export function layoutForest(nodes, forest, width) {
  const countLeaves = (id) =>
    nodes[id].left
      ? countLeaves(nodes[id].left) + countLeaves(nodes[id].right)
      : 1;
  const leaves = forest.reduce((n, id) => n + countLeaves(id), 0);
  let cursor = (width - leaves * SLOT - (forest.length - 1) * GAP) / 2;
  const places = {};
  const place = (id, depth) => {
    const node = nodes[id];
    const y = PAD + depth * LEVEL;
    if (!node.left) {
      places[id] = { x: cursor + SLOT / 2, y };
      cursor += SLOT;
    } else {
      place(node.left, depth + 1);
      place(node.right, depth + 1);
      places[id] = {
        x: (places[node.left].x + places[node.right].x) / 2,
        y,
      };
    }
  };
  for (const id of forest) {
    place(id, 0);
    cursor += GAP;
  }
  return places;
}
