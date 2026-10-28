import test from "node:test";
import assert from "node:assert/strict";
import {
  buildListTrace,
  createListModel,
  initialListStep,
  listOrder,
  listValues,
} from "../src/logic/linkedListTrace.js";
import { createPlaybackState, playbackReducer } from "../src/logic/playback.js";
import * as legacy from "../src/logic/linkedListInteractive.js";

const variants = {
  singly: "linked-list",
  doubly: "doubly-list",
  circular: "circular-list",
};
function topology(model) {
  const order = listOrder(model);
  assert.equal(order.length, model.size);
  assert.equal(Object.keys(model.nodes).length, model.size);
  assert.equal(model.head, order[0] ?? null);
  assert.equal(model.tail, order.at(-1) ?? null);
  order.forEach((id, i) => {
    assert.equal(
      model.nodes[id].next,
      order[i + 1] ?? (model.variant === "circular" ? order[0] : null),
    );
    if (model.variant === "doubly")
      assert.equal(model.nodes[id].prev, order[i - 1] ?? null);
  });
}
function snapshots(trace) {
  const ids = new Set();
  for (let i = 0; i < trace.steps.length; i++) {
    const step = trace.steps[i];
    assert.ok(!ids.has(step.id));
    ids.add(step.id);
    assert.equal(step.operationId, trace.operationId);
    for (const node of Object.values(step.graph.nodes)) {
      if (node.next) assert.ok(step.graph.nodes[node.next]);
      if (node.prev) assert.ok(step.graph.nodes[node.prev]);
    }
    for (const id of [
      step.graph.head,
      step.graph.tail,
      ...Object.values(step.variables),
    ])
      if (id)
        assert.ok(
          step.graph.nodes[id],
          `${step.event}: reference to missing ${id}`,
        );
    if (step.codeLine)
      assert.ok(step.source.split("\n")[step.codeLine - 1]?.trim());
    assert.doesNotMatch(step.source, /@(?:allocate|start|head|follow)/);
    if (step.event.startsWith("assign-") && i) {
      const changed = step.changed,
        previous = trace.steps[i - 1];
      const holder =
        changed.id === "external" ? step.graph : step.graph.nodes[changed.id];
      const old =
        changed.id === "external"
          ? previous.graph
          : previous.graph.nodes[changed.id];
      assert.equal(holder[changed.field], changed.to);
      assert.equal(old[changed.field], changed.from);
      // Every assignment snapshot changes exactly its declared reference.
      const expected = structuredClone(previous.graph);
      (changed.id === "external" ? expected : expected.nodes[changed.id])[
        changed.field
      ] = changed.to;
      assert.deepEqual(step.graph, expected);
    }
  }
}

test("all list variants preserve contracts and topology for sizes 0–16 and insertion boundaries", () => {
  let cases = 0;
  for (const [variant, type] of Object.entries(variants)) {
    for (let size = 0; size <= 16; size++) {
      const values = Array.from(
        { length: size },
        (_, i) => [0, 42, 42, 9999][i % 4],
      );
      const input = createListModel(values, variant),
        original = structuredClone(input);
      if (size < 16)
        for (let index = 0; index <= size; index++) {
          const trace = buildListTrace(input, "insertAt", {
            value: 42,
            index,
            operationId: `insert-${variant}-${size}-${index}`,
          });
          assert.deepEqual(
            listValues(trace.model),
            legacy.buildInsertAtSteps(values, 42, index, type).at(-1).array,
          );
          for (const id of Object.keys(input.nodes))
            assert.equal(trace.model.nodes[id].value, input.nodes[id].value);
          topology(trace.model);
          snapshots(trace);
          cases++;
        }
      for (const value of [0, 42, 9999, 37]) {
        const trace = buildListTrace(input, "delete", { value });
        assert.deepEqual(
          listValues(trace.model),
          legacy.buildDeleteSteps(values, value, type).at(-1).array,
        );
        const removed = values.indexOf(value);
        assert.deepEqual(
          listOrder(trace.model),
          listOrder(input).filter((_, i) => i !== removed),
        );
        topology(trace.model);
        snapshots(trace);
        cases++;
        const search = buildListTrace(input, "search", { value });
        assert.deepEqual(search.model, input);
        assert.equal(
          search.steps.at(-1).result,
          removed < 0 ? "not-found" : "found",
        );
        snapshots(search);
        cases++;
      }
      for (const operation of variant === "doubly"
        ? ["forward", "backward"]
        : ["forward"]) {
        const trace = buildListTrace(input, operation);
        assert.deepEqual(trace.model, input);
        assert.deepEqual(
          trace.steps.at(-1).output,
          operation === "backward" ? values.slice().reverse() : values,
        );
        snapshots(trace);
        cases++;
      }
      assert.deepEqual(input, original);
    }
  }
  assert.ok(cases > 800);
});

test("doubly linked insertion records independent forward/backward writes and detached allocation", () => {
  const model = createListModel([42, 18, 73], "doubly"),
    ids = listOrder(model);
  const trace = buildListTrace(model, "insertAt", { value: 25, index: 1 });
  const allocation = trace.steps.find((step) => step.event === "allocate");
  assert.equal(allocation.graph.size, 3);
  assert.equal(Object.keys(allocation.graph.nodes).length, 4);
  assert.equal(listOrder(allocation.graph).includes(allocation.newNode), false);
  assert.equal(allocation.graph.nodes[allocation.newNode].next, null);
  const writes = trace.steps.filter((step) => step.event.startsWith("assign-"));
  assert.deepEqual(
    writes.map((step) => [step.changed.id, step.changed.field]),
    [
      [allocation.newNode, "next"],
      [ids[0], "next"],
      [allocation.newNode, "prev"],
      [ids[1], "prev"],
    ],
  );
  assert.equal(writes[1].graph.nodes[ids[1]].prev, ids[0]);
  assert.equal(writes[3].graph.nodes[ids[1]].prev, allocation.newNode);
});

test("deletion bypasses before release, preserves duplicate identity, and closes circular boundaries", () => {
  for (const variant of Object.keys(variants)) {
    const model = createListModel([42, 18, 18, 73], variant),
      ids = listOrder(model);
    const trace = buildListTrace(model, "delete", { value: 18 });
    const bypass = trace.steps.find((step) => step.event === "assign-next");
    assert.equal(bypass.graph.nodes[ids[0]].next, ids[2]);
    assert.ok(
      bypass.graph.nodes[ids[1]],
      "Target remains allocated after bypass",
    );
    assert.equal(trace.model.nodes[ids[1]], undefined);
    assert.ok(trace.model.nodes[ids[2]]);
    const release = trace.steps.findIndex((step) => step.event === "release");
    assert.ok(release > trace.steps.indexOf(bypass));
    const single = buildListTrace(createListModel([9999], variant), "delete", {
      value: 9999,
    });
    topology(single.model);
    snapshots(single);
  }
});

test("replay, restart, cancellation and repeated finish never apply a mutation twice", () => {
  for (const variant of Object.keys(variants)) {
    const model = createListModel([42, 42], variant);
    for (const operation of ["insertHead", "delete"]) {
      const trace = buildListTrace(model, operation, {
        value: 42,
        operationId: `${operation}-${variant}`,
      });
      let state = createPlaybackState(model, initialListStep(model));
      state = playbackReducer(state, {
        type: "begin",
        steps: trace.steps,
        model: trace.model,
        label: trace.summary,
      });
      assert.deepEqual(state.committed, model);
      const cancelled = playbackReducer(state, {
        type: "cancel",
        step: initialListStep(model),
      });
      assert.deepEqual(cancelled.committed, model);
      state = playbackReducer(state, { type: "finish" });
      for (let run = 0; run < 4; run++) {
        state = playbackReducer(state, { type: "reset" });
        for (let i = 0; i < trace.steps.length; i++)
          state = playbackReducer(state, { type: "tick" });
        state = playbackReducer(state, { type: "finish" });
      }
      assert.deepEqual(state.committed, trace.model);
      assert.equal(state.history.length, 1);
    }
  }
});

test("values, full capacity, indexes and unsupported backward traversal remain validated", () => {
  const full = createListModel(Array(16).fill(9999));
  assert.throws(
    () => buildListTrace(full, "insertHead", { value: 1 }),
    /16 nodes/,
  );
  const empty = createListModel([]);
  for (const value of [-1, 10000, NaN, 1.5])
    assert.throws(() => buildListTrace(empty, "insertHead", { value }));
  for (const index of [-1, 1, 0.5])
    assert.throws(
      () => buildListTrace(empty, "insertAt", { value: 1, index }),
      /index/,
    );
  assert.throws(() => buildListTrace(empty, "backward"), /doubly/);
  const inserted = buildListTrace(empty, "insertHead", { value: 0 });
  topology(inserted.model);
});
