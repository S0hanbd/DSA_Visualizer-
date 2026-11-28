// Trie model and step builders. Models are immutable plain objects:
// { root: { id, char, end, children: { [char]: node } }, nextId }.
export const TRIE_LIMITS = Object.freeze({ wordLength: 12, nodes: 60 });

export const createTrie = () => ({
  root: { id: "t0", char: "", end: false, children: {} },
  nextId: 1,
});

const clone = (model) => structuredClone(model);
const sortedKeys = (node) => Object.keys(node.children).sort();

export function normalizeWord(input, { allowEmpty = false } = {}) {
  const word = String(input ?? "")
    .trim()
    .toLowerCase();
  if (!word && !allowEmpty) throw new Error("Enter a word of letters a–z.");
  if (!/^[a-z]*$/.test(word))
    throw new Error("Use lowercase letters a–z only, with no spaces.");
  if (word.length > TRIE_LIMITS.wordLength)
    throw new Error(`Words may have at most ${TRIE_LIMITS.wordLength} letters.`);
  return word;
}

export const trieNodeCount = (model) => {
  const count = (node) =>
    1 + Object.values(node.children).reduce((sum, c) => sum + count(c), 0);
  return count(model.root);
};

/** Every stored word at or below `node`, alphabetical. */
export function collectWords(node, prefix = "") {
  const words = node.end ? [prefix] : [];
  for (const key of sortedKeys(node))
    words.push(...collectWords(node.children[key], prefix + key));
  return words;
}
export const trieWords = (model) => collectWords(model.root);

/** Tidy layout: leaves take consecutive columns and parents center over children. */
export function layoutTrie(model) {
  const nodes = [],
    edges = [];
  let column = 0;
  const place = (node, depth, parent) => {
    const keys = sortedKeys(node);
    const kids = keys.map((key) => place(node.children[key], depth + 1, node));
    const x = kids.length
      ? (kids[0].x + kids.at(-1).x) / 2
      : column++ * 58;
    const entry = {
      id: node.id,
      char: node.char,
      end: node.end,
      x,
      y: depth * 76,
      depth,
    };
    nodes.push(entry);
    if (parent)
      edges.push({ from: parent.id, to: node.id, char: node.char });
    return entry;
  };
  place(model.root, 0, null);
  return { nodes, edges };
}

function session(model, status = "Processing") {
  const steps = [];
  const push = (event, explanation, markers = {}, snapshot = model) =>
    steps.push({
      trie: clone(snapshot),
      explanation,
      event,
      status,
      markers: {
        path: [],
        active: null,
        created: null,
        pruning: null,
        result: null,
        ...markers,
      },
    });
  return { steps, push };
}

export function buildTrieInsertResult(model, input) {
  const word = normalizeWord(input);
  const next = clone(model);
  const { steps, push } = session(next);
  let node = next.root;
  const path = [node.id];
  push("start", `Insert "${word}". Start at the root.`, { path: [...path] });
  let created = 0;
  for (const char of word) {
    if (node.children[char]) {
      node = node.children[char];
      path.push(node.id);
      push("follow", `Edge '${char}' exists. Follow it.`, {
        path: [...path],
        active: node.id,
      });
    } else {
      if (trieNodeCount(next) >= TRIE_LIMITS.nodes)
        throw new Error(
          `The trie is limited to ${TRIE_LIMITS.nodes} nodes. Delete a word or clear the model.`,
        );
      const child = {
        id: `t${next.nextId++}`,
        char,
        end: false,
        children: {},
      };
      node.children[char] = child;
      node = child;
      created++;
      path.push(node.id);
      push("create", `No edge '${char}'. Create a new node for it.`, {
        path: [...path],
        active: node.id,
        created: node.id,
      });
    }
  }
  const already = node.end;
  node.end = true;
  push(
    "markEnd",
    already
      ? `"${word}" was already stored; the end-of-word marker stays set.`
      : `Mark this node as the end of "${word}"${created ? ` (${created} new ${created === 1 ? "node" : "nodes"} created)` : " (it only reused existing nodes)"}.`,
    { path: [...path], active: node.id, result: !already },
  );
  return { steps, finalModel: next };
}

function walk(model, input, { prefixOnly }) {
  const word = normalizeWord(input, { allowEmpty: prefixOnly });
  const { steps, push } = session(model);
  let node = model.root;
  const path = [node.id];
  const label = prefixOnly ? "prefix" : "word";
  push(
    "walkStart",
    `${prefixOnly ? "Check the prefix" : "Search for"} "${word}". Start at the root.`,
    { path: [...path] },
  );
  for (const char of word) {
    const child = node.children[char];
    if (!child) {
      push(
        "missing",
        `No edge '${char}' from here, so "${word}" is not ${prefixOnly ? "a prefix of any stored word" : "in the trie"}.`,
        { path: [...path], active: node.id, result: false },
      );
      return { steps, found: false, word };
    }
    node = child;
    path.push(node.id);
    push("walk", `Follow edge '${char}'.`, {
      path: [...path],
      active: node.id,
    });
  }
  if (prefixOnly) {
    const words = collectWords(node, word);
    push(
      "prefix",
      words.length || !word
        ? `The whole ${label} exists. Words starting with "${word}": ${words.join(", ") || "none stored yet"}.`
        : `"${word}" is a path in the trie, but no stored word passes through it.`,
      { path: [...path], active: node.id, result: words.length > 0 },
    );
    return { steps, found: words.length > 0, word, words };
  }
  push(
    "found",
    node.end
      ? `End-of-word marker set: "${word}" is stored.`
      : `The path exists, but there is no end-of-word marker. "${word}" is only a prefix.`,
    { path: [...path], active: node.id, result: node.end },
  );
  return { steps, found: node.end, word };
}

export const buildTrieSearchResult = (model, input) =>
  walk(model, input, { prefixOnly: false });
export const buildTrieStartsWithResult = (model, input) =>
  walk(model, input, { prefixOnly: true });

export function buildTrieDeleteResult(model, input) {
  const word = normalizeWord(input);
  const next = clone(model);
  const { steps, push } = session(next);
  let node = next.root;
  const nodes = [node];
  push("deleteStart", `Delete "${word}". Walk its path first.`, {
    path: [node.id],
  });
  for (const char of word) {
    const child = node.children[char];
    if (!child) {
      push("notFound", `No edge '${char}', so "${word}" is not stored.`, {
        path: nodes.map((n) => n.id),
        active: node.id,
        result: false,
      });
      return { steps, finalModel: model, deleted: false };
    }
    node = child;
    nodes.push(node);
    push("deletePath", `Follow edge '${char}'.`, {
      path: nodes.map((n) => n.id),
      active: node.id,
    });
  }
  if (!node.end) {
    push(
      "notWord",
      `The path exists but has no end-of-word marker, so "${word}" is not stored.`,
      { path: nodes.map((n) => n.id), active: node.id, result: false },
    );
    return { steps, finalModel: model, deleted: false };
  }
  node.end = false;
  push("unmark", `Clear the end-of-word marker on this node.`, {
    path: nodes.map((n) => n.id),
    active: node.id,
  });
  for (let i = nodes.length - 1; i > 0; i--) {
    const current = nodes[i],
      parent = nodes[i - 1];
    const char = word[i - 1];
    if (current.end || Object.keys(current.children).length) {
      push(
        "keep",
        current.end
          ? `Keep this node: it ends another word.`
          : `Keep this node: other words continue through it.`,
        {
          path: nodes.slice(0, i + 1).map((n) => n.id),
          active: current.id,
        },
      );
      break;
    }
    push(
      "prune",
      `Node '${char}' has no children and ends no word. Remove it.`,
      {
        path: nodes.slice(0, i + 1).map((n) => n.id),
        active: current.id,
        pruning: current.id,
      },
    );
    delete parent.children[char];
    push("prune", `Removed node '${char}'.`, {
      path: nodes.slice(0, i).map((n) => n.id),
      active: parent.id,
    });
  }
  push("complete", `"${word}" deleted.`, {
    path: [],
    result: true,
  });
  return { steps, finalModel: next, deleted: true };
}
