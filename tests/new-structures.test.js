import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRBDeleteResult,
  buildRBInsertResult,
  buildRBSearchSteps,
} from "../src/logic/treeInteractive.js";
import {
  buildTrieDeleteResult,
  buildTrieInsertResult,
  buildTrieSearchResult,
  buildTrieStartsWithResult,
  createTrie,
  trieNodeCount,
  trieWords,
} from "../src/logic/trieInteractive.js";
import {
  STACK_ANCHORS,
  buildStackTrace,
  createStackModel,
} from "../src/logic/linkedStackTrace.js";
import { listOrder } from "../src/logic/linkedListTrace.js";
import { algorithmMap } from "../src/data/algorithms.js";
import { educationalSource } from "../src/data/educationalCode.js";

// Small deterministic generator so failures are reproducible.
const random = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** Returns the black height and asserts every red-black rule. */
function checkRedBlack(root) {
  if (!root) return 0;
  assert.equal(root.color, "black", "root must be black");
  const walk = (node) => {
    if (!node) return 1;
    assert.ok(["red", "black"].includes(node.color));
    if (node.color === "red") {
      assert.ok(!node.left || node.left.color === "black", "red-red");
      assert.ok(!node.right || node.right.color === "black", "red-red");
    }
    const left = walk(node.left),
      right = walk(node.right);
    assert.equal(left, right, "unequal black height");
    return left + (node.color === "black" ? 1 : 0);
  };
  return walk(root);
}
const inorder = (n) =>
  n ? [...inorder(n.left), n.val, ...inorder(n.right)] : [];
const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);

test("red-black inserts keep the root black, forbid red-red and equalize black height", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const next = random(seed);
    const values = Array.from({ length: 31 }, () => Math.floor(next() * 200));
    // Insert in small batches so the committed model is reused between operations.
    let model = null;
    for (let i = 0; i < values.length; i += 5) {
      const result = buildRBInsertResult(model, values.slice(i, i + 5));
      model = result.finalModel;
      checkRedBlack(model);
      for (const step of result.steps) if (step.tree) checkSteps(step);
    }
    assert.deepEqual(
      inorder(model),
      [...values].sort((a, b) => a - b),
    );
    assert.ok(height(model) <= 2 * Math.log2(32));
  }
});
function checkSteps(step) {
  // Every intermediate snapshot is a valid binary tree with colored nodes.
  const seen = new Set();
  const walk = (node) => {
    if (!node) return;
    assert.ok(!seen.has(node.id));
    seen.add(node.id);
    assert.ok(["red", "black"].includes(node.color));
    walk(node.left);
    walk(node.right);
  };
  walk(step.tree);
}

test("red-black insertion handles sorted input and reports fix-up cases", () => {
  const ascending = buildRBInsertResult(
    null,
    Array.from({ length: 31 }, (_, i) => i),
  );
  checkRedBlack(ascending.finalModel);
  assert.ok(height(ascending.finalModel) <= 10);
  const events = new Set(ascending.steps.map((s) => s.event));
  for (const event of ["uncleRed", "line", "rotateLeft", "rootBlack"])
    assert.ok(events.has(event), event);
  const zigzag = buildRBInsertResult(null, [10, 5, 15, 3, 4]);
  assert.ok(zigzag.steps.some((s) => s.event === "triangle"));
  assert.match(
    zigzag.steps.find((s) => s.event === "uncleRed").explanation,
    /Case 1/,
  );
  assert.match(
    zigzag.steps.find((s) => s.event === "triangle").explanation,
    /Case 2/,
  );
  assert.match(
    zigzag.steps.find((s) => s.event === "line").explanation,
    /Case 3/,
  );
  checkRedBlack(zigzag.finalModel);
  // The previous model is never mutated.
  const before = structuredClone(ascending.finalModel);
  buildRBInsertResult(ascending.finalModel, []);
  assert.deepEqual(ascending.finalModel, before);
});

test("red-black deletion preserves every invariant and the key multiset", () => {
  for (let seed = 100; seed < 120; seed++) {
    const next = random(seed);
    const values = Array.from({ length: 28 }, () => Math.floor(next() * 90));
    let model = buildRBInsertResult(null, values).finalModel;
    const expected = [...values].sort((a, b) => a - b);
    const order = [...values].sort(() => next() - 0.5);
    for (const value of order) {
      const result = buildRBDeleteResult(model, value);
      model = result.finalModel;
      expected.splice(expected.indexOf(value), 1);
      checkRedBlack(model);
      assert.deepEqual(inorder(model), expected);
      for (const step of result.steps) if (step.tree) checkSteps(step);
    }
    assert.equal(model, null);
  }
  const missing = buildRBDeleteResult(
    buildRBInsertResult(null, [2, 1, 3]).finalModel,
    9,
  );
  assert.deepEqual(inorder(missing.finalModel), [1, 2, 3]);
  assert.equal(missing.steps.at(-1).event, "deleteMissing");
});

test("red-black deletion reports its fix-up cases and search finds values", () => {
  const events = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const next = random(seed);
    const values = Array.from({ length: 25 }, () => Math.floor(next() * 80));
    let current = buildRBInsertResult(null, values).finalModel;
    for (const value of values.slice(0, 18)) {
      const result = buildRBDeleteResult(current, value);
      result.steps.forEach((s) => events.add(s.event));
      current = result.finalModel;
    }
  }
  for (const event of [
    "successor",
    "needFix",
    "siblingRed",
    "siblingBlack",
    "nearRed",
    "farRed",
    "absorb",
    "deleted",
  ])
    assert.ok(events.has(event), event);
  const model = buildRBInsertResult(
    null,
    Array.from({ length: 31 }, (_, i) => i),
  ).finalModel;
  assert.equal(buildRBSearchSteps(model, 17).at(-1).event, "found");
  assert.equal(buildRBSearchSteps(model, 99).at(-1).event, "notFound");
  assert.equal(buildRBSearchSteps(null, 1).at(-1).event, "notFound");
});

test("trie insert, search, startsWith and delete", () => {
  let trie = createTrie();
  for (const word of ["car", "card", "care", "cat", "dog"])
    trie = buildTrieInsertResult(trie, word).finalModel;
  assert.deepEqual(trieWords(trie), ["car", "card", "care", "cat", "dog"]);
  assert.equal(trieNodeCount(trie), 1 + 3 + 3 + 3); // root, c-a-r, d-e-t, d-o-g
  const found = (word) => buildTrieSearchResult(trie, word).found;
  assert.ok(found("car") && found("card") && found("dog"));
  assert.ok(!found("ca") && !found("cards") && !found("do") && !found("x"));
  const prefix = buildTrieStartsWithResult(trie, "car");
  assert.ok(prefix.found);
  assert.deepEqual(prefix.words, ["car", "card", "care"]);
  assert.ok(!buildTrieStartsWithResult(trie, "cow").found);
  assert.ok(buildTrieStartsWithResult(trie, "ca").found);
  // Prefix of nothing stored.
  assert.equal(
    buildTrieSearchResult(trie, "ca").steps.at(-1).markers.result,
    false,
  );
  // Insert records created nodes; an existing word creates none.
  const again = buildTrieInsertResult(trie, "car");
  assert.ok(again.steps.every((s) => s.event !== "create"));
  assert.deepEqual(again.finalModel, trie);
  const extend = buildTrieInsertResult(trie, "cart");
  assert.equal(extend.steps.filter((s) => s.event === "create").length, 1);
});

test("trie delete prunes only nodes no other word needs", () => {
  let trie = createTrie();
  for (const word of ["car", "card", "cat"])
    trie = buildTrieInsertResult(trie, word).finalModel;
  const nodes = trieNodeCount(trie);
  // "card" ends a leaf; 'd' is pruned but 'r' ends "car".
  let result = buildTrieDeleteResult(trie, "card");
  assert.ok(result.deleted);
  assert.equal(trieNodeCount(result.finalModel), nodes - 1);
  assert.deepEqual(trieWords(result.finalModel), ["car", "cat"]);
  assert.ok(result.steps.some((s) => s.event === "keep"));
  // Deleting "car" while "card" remains only clears the marker.
  result = buildTrieDeleteResult(trie, "car");
  assert.equal(trieNodeCount(result.finalModel), nodes);
  assert.deepEqual(trieWords(result.finalModel), ["card", "cat"]);
  // Deleting everything restores the empty root.
  let current = trie;
  for (const word of ["cat", "card", "car"])
    current = buildTrieDeleteResult(current, word).finalModel;
  assert.deepEqual(current, { ...createTrie(), nextId: current.nextId });
  assert.equal(trieNodeCount(current), 1);
  // Missing words and bare prefixes do not change the model.
  for (const word of ["ca", "dog", "cards"]) {
    const miss = buildTrieDeleteResult(trie, word);
    assert.equal(miss.deleted, false);
    assert.equal(miss.finalModel, trie);
  }
  assert.throws(() => buildTrieInsertResult(trie, "Car1"), /lowercase/);
  assert.throws(() => buildTrieInsertResult(trie, ""), /letters/);
  assert.throws(() => buildTrieInsertResult(trie, "a".repeat(13)), /at most/);
});

test("linked-list stack follows LIFO order with the head as the top", () => {
  let model = createStackModel();
  const apply = (operation, value) => {
    const trace = buildStackTrace(model, operation, value, "t");
    model = trace.model;
    return trace;
  };
  const top = () => (model.head ? model.nodes[model.head].value : null);
  const values = () => listOrder(model).map((id) => model.nodes[id].value);
  for (const v of [1, 2, 3, 4]) {
    apply("push", v);
    assert.equal(top(), v);
  }
  assert.deepEqual(values(), [4, 3, 2, 1]);
  const peek = apply("peek", undefined);
  assert.equal(peek.result, 4);
  assert.deepEqual(values(), [4, 3, 2, 1]);
  const popped = [];
  while (model.size) popped.push(apply("pop").result);
  assert.deepEqual(popped, [4, 3, 2, 1]);
  assert.equal(model.head, null);
  assert.throws(() => buildStackTrace(model, "pop"), /underflow/);
  assert.throws(() => buildStackTrace(model, "peek"), /empty/);
  // Duplicates still pop the head, not a deeper equal value.
  apply("push", 5);
  apply("push", 7);
  apply("push", 5);
  const id = model.head;
  assert.equal(apply("pop").result, 5);
  assert.ok(!model.nodes[id]);
  assert.deepEqual(values(), [7, 5]);
  for (let i = 0; i < 14; i++) apply("push", i);
  assert.throws(() => buildStackTrace(model, "push", 1), /overflow/);
});

test("new structure sources define an anchor for every step event", () => {
  const events = {
    "red-black-tree": [
      ...buildRBInsertResult(null, [10, 5, 15, 1, 7, 6, 20, 25, 30]).steps,
      ...buildRBDeleteResult(
        buildRBInsertResult(
          null,
          Array.from({ length: 15 }, (_, i) => i),
        ).finalModel,
        3,
      ).steps,
      ...buildRBSearchSteps(null, 3),
    ].map((s) => s.event),
    trie: (() => {
      const base = buildTrieInsertResult(createTrie(), "car");
      const two = buildTrieInsertResult(base.finalModel, "card");
      return [
        ...base.steps,
        ...buildTrieSearchResult(two.finalModel, "carx").steps,
        ...buildTrieStartsWithResult(two.finalModel, "ca").steps,
        ...buildTrieDeleteResult(two.finalModel, "card").steps,
        ...buildTrieDeleteResult(two.finalModel, "ca").steps,
        ...buildTrieDeleteResult(two.finalModel, "cx").steps,
      ].map((s) => s.event);
    })(),
    "stack-linked-list": Object.values(STACK_ANCHORS).flatMap((map) =>
      Object.values(map),
    ),
  };
  for (const [slug, list] of Object.entries(events)) {
    const { anchors } = educationalSource(algorithmMap[slug]);
    for (const event of new Set(list))
      assert.ok(anchors[event], `${slug}: ${event}`);
  }
});

test("linked stack ends each operation with stack wording", async () => {
  const { buildStackTrace, createStackModel } =
    await import("../src/logic/linkedStackTrace.js");
  const last = (model, op, value) =>
    buildStackTrace(model, op, value, 1).steps.at(-1).explanation;
  const two = createStackModel([12, 7]);
  assert.match(
    last(createStackModel([7]), "push", 12),
    /12 is on top, and the stack holds 2 values/,
  );
  assert.match(last(two, "pop"), /12 is removed\. 7 is the new top/);
  assert.match(last(createStackModel([7]), "pop"), /The stack is now empty/);
  assert.match(last(two, "peek"), /The top is 12/);
});

test("linked stack push wording is singular for one value", async () => {
  const { buildStackTrace, createStackModel } =
    await import("../src/logic/linkedStackTrace.js");
  const text = buildStackTrace(createStackModel([]), "push", 7, 1).steps.at(
    -1,
  ).explanation;
  assert.match(text, /the stack holds 1 value\./);
});

test("bulk push puts the last value on top and respects the 16 limit", async () => {
  const { bulkPushValues } = await import("../src/logic/linkedStackTrace.js");
  assert.deepEqual(bulkPushValues([9], "3 5,8"), [8, 5, 3, 9]);
  assert.equal(bulkPushValues([], Array(16).fill(1).join(" ")).length, 16);
  assert.throws(
    () => bulkPushValues([1], Array(16).fill(2).join(" ")),
    /15 positions remain/,
  );
  assert.throws(() => bulkPushValues([], "3 x"), /valid/);
  assert.throws(() => bulkPushValues([], "10000"));
});
