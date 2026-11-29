import test from "node:test";
import assert from "node:assert/strict";
import {
  STEP_TYPES,
  MARK_KEYS,
  toSteps,
  toStep,
} from "../src/logic/stepModel.js";
import { buildBubbleSortSteps } from "../src/logic/bubbleSortSimulation.js";
import {
  buildLCS,
  advancedExamples,
} from "../src/logic/advancedSimulations.js";
import { buildBfsSteps, EXAMPLE_GRAPH } from "../src/logic/graphInteractive.js";
import { buildBSTInsertSteps } from "../src/logic/treeInteractive.js";
import {
  buildTrieInsertResult,
  createTrie,
} from "../src/logic/trieInteractive.js";
import { buildPushSteps } from "../src/logic/stackInteractive.js";
import { buildEnqueueSteps } from "../src/logic/queueInteractive.js";
import {
  buildListTrace,
  createListModel,
} from "../src/logic/linkedListTrace.js";
import { buildNQueensSteps } from "../src/logic/nQueensSimulation.js";
import { buildGraphColoringSteps } from "../src/logic/graphColoringSimulation.js";
import { educationalSource } from "../src/data/educationalCode.js";

const check = (raw, family) => {
  assert.ok(raw.length > 0, family);
  const steps = toSteps(raw, family);
  assert.equal(steps.length, raw.length);
  for (const s of steps) {
    assert.ok(STEP_TYPES.includes(s.type), `${family}: ${s.type}`);
    assert.ok(typeof s.narration === "string" && s.narration.length > 0);
    for (const k of MARK_KEYS) assert.ok(Array.isArray(s.marks[k]), k);
    assert.equal(typeof s.state, "object");
  }
  return steps;
};

test("array family: bubble sort", () => {
  const steps = check(buildBubbleSortSteps([5, 2, 8, 1, 9]), "array");
  assert.ok(
    steps.some((s) => s.type === "compare" && s.marks.looking.length === 2),
  );
  const a = steps.at(-1).state.array;
  assert.deepEqual(
    a,
    [...a].sort((x, y) => x - y),
  );
});

test("advanced family: lcs anchors match educationalCode", () => {
  const steps = check(buildLCS(advancedExamples.lcs).steps, "advanced");
  const { anchors } = educationalSource({ slug: "lcs", code: "" });
  for (const s of steps) {
    assert.ok(s.anchor);
    assert.ok(s.anchor in anchors, s.anchor);
  }
});

test("other families normalize real builder output", () => {
  const { nodes, edges } = EXAMPLE_GRAPH;
  check(buildBfsSteps(nodes, edges, nodes[0].id, null), "graph");
  check(buildBSTInsertSteps(null, [4, 2, 6]), "tree");
  check(buildTrieInsertResult(createTrie(), "cat").steps, "trie");
  check(buildPushSteps([1, 2], 3), "stack");
  check(buildEnqueueSteps({ array: [], front: -1, rear: -1 }, 3), "queue");
  const model = createListModel([1, 2, 3], "singly");
  check(
    buildListTrace(model, "insertAt", { value: 9, index: 1 }).steps,
    "linked",
  );
  check(buildNQueensSteps(4), "queens");
  const ring = {
    nodes: [{ id: "A" }, { id: "B" }, { id: "C" }],
    edges: [
      { source: "A", target: "B" },
      { source: "B", target: "C" },
      { source: "A", target: "C" },
    ],
  };
  check(buildGraphColoringSteps(ring.nodes, ring.edges, 3), "coloring");
});

test("never throws on unknown input", () => {
  for (const bad of [
    null,
    undefined,
    5,
    "x",
    {},
    { explanation: 3, markers: 7 },
  ])
    assert.equal(typeof toStep(bad, "nope").narration, "string");
});

test("toSteps uses the slug for per-algorithm code anchors", () => {
  const raw = buildPushSteps([1, 2], 3);
  // Steps without an explicit event rely on the slug to find the anchor.
  const bare = raw.map((step) => ({ ...step, event: undefined }));
  const withSlug = toSteps(bare, "stack", "stack-array");
  assert.ok(
    withSlug.some((step) => step.anchor === "start"),
    "stack-array push steps map to the @start anchor",
  );
  assert.ok(toSteps(bare, "stack").every((step) => step.anchor !== "start"));
});
