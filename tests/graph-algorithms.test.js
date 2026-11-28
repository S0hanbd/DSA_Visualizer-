import test from "node:test";
import assert from "node:assert/strict";
import {
  EXAMPLE_ASTAR_GRAPH,
  EXAMPLE_CYCLIC_GRAPH,
  EXAMPLE_DAG,
  EXAMPLE_GRAPH,
  EXAMPLE_GRAPH_2,
  EXAMPLE_GRAPH_3,
  EXAMPLE_GRAPH_4,
  buildAStarSteps,
  buildDijkstraSteps,
  buildTopologicalSortSteps,
  computeAStarScale,
} from "../src/logic/graphInteractive.js";
import { educationalSource } from "../src/data/educationalCode.js";
import { algorithmMap } from "../src/data/algorithms.js";

const edge = (source, target, weight = 1) => ({ source, target, weight });
const ids = (...list) => list.map((id) => ({ id, x: 0, y: 0 }));

test("Kahn topological sort orders the example DAG and respects every edge", () => {
  const last = buildTopologicalSortSteps(
    EXAMPLE_DAG.nodes,
    EXAMPLE_DAG.edges,
  ).at(-1);
  assert.equal(last.outcome, "sorted");
  assert.deepEqual(last.markers.order, ["A", "B", "C", "D", "E", "F"]);
  const index = Object.fromEntries(last.markers.order.map((id, i) => [id, i]));
  for (const e of EXAMPLE_DAG.edges)
    assert.ok(index[e.source] < index[e.target]);
});

test("Kahn uses FIFO queue order on a diamond and handles disconnected nodes", () => {
  const diamond = buildTopologicalSortSteps(ids("A", "B", "C", "D"), [
    edge("A", "C"),
    edge("A", "B"),
    edge("B", "D"),
    edge("C", "D"),
  ]).at(-1);
  assert.deepEqual(diamond.markers.order, ["A", "C", "B", "D"]);
  const isolated = buildTopologicalSortSteps(ids("X", "Y"), []).at(-1);
  assert.deepEqual(isolated.markers.order, ["X", "Y"]);
});

test("Kahn reports cycles and the unprocessed nodes", () => {
  const last = buildTopologicalSortSteps(
    EXAMPLE_CYCLIC_GRAPH.nodes,
    EXAMPLE_CYCLIC_GRAPH.edges,
  ).at(-1);
  assert.equal(last.outcome, "cycle");
  assert.equal(last.markers.success, false);
  assert.deepEqual(last.markers.order, ["A", "B"]);
  assert.deepEqual(last.markers.cycleNodes, ["C", "D", "E", "F"]);
  assert.match(last.explanation, /Cycle detected/);
  const twoCycle = buildTopologicalSortSteps(ids("A", "B"), [
    edge("A", "B"),
    edge("B", "A"),
  ]).at(-1);
  assert.equal(twoCycle.outcome, "cycle");
  assert.deepEqual(twoCycle.markers.order, []);
});

test("Kahn rejects invalid graphs", () => {
  assert.equal(
    buildTopologicalSortSteps(ids("A"), [edge("A", "A")]).at(-1).status,
    "Error",
  );
  assert.equal(
    buildTopologicalSortSteps(ids("A", "B"), [
      edge("A", "B"),
      edge("A", "B"),
    ]).at(-1).status,
    "Error",
  );
});

test("A* cost equals Dijkstra for every node pair on every example graph", () => {
  let compared = 0;
  for (const graph of [
    EXAMPLE_GRAPH,
    EXAMPLE_GRAPH_2,
    EXAMPLE_GRAPH_3,
    EXAMPLE_GRAPH_4,
    EXAMPLE_ASTAR_GRAPH,
  ])
    for (const a of graph.nodes)
      for (const b of graph.nodes) {
        const star = buildAStarSteps(graph.nodes, graph.edges, a.id, b.id).at(
          -1,
        );
        const dij = buildDijkstraSteps(graph.nodes, graph.edges, a.id, b.id).at(
          -1,
        );
        assert.equal(star.markers.success, true, `${a.id}->${b.id}`);
        assert.equal(
          star.markers.g[b.id],
          dij.markers.distances[b.id],
          `${a.id}->${b.id}`,
        );
        assert.equal(star.markers.path[0], a.id);
        assert.equal(star.markers.path.at(-1), b.id);
        compared++;
      }
  assert.ok(compared > 100);
});

test("A* default example finds A to G with cost 16 and tracks open and closed sets", () => {
  const steps = buildAStarSteps(
    EXAMPLE_ASTAR_GRAPH.nodes,
    EXAMPLE_ASTAR_GRAPH.edges,
    "A",
    "G",
  );
  const last = steps.at(-1);
  assert.deepEqual(last.markers.path, ["A", "B", "E", "G"]);
  assert.equal(last.markers.g.G, 16);
  assert.ok(steps.some((s) => s.markers.open?.length > 1));
  assert.ok(steps.some((s) => s.markers.closed?.length > 0));
  assert.ok(last.markers.f.G === last.markers.g.G + last.markers.h.G);
  assert.equal(last.markers.h.G, 0);
});

test("A* default weights are at least the scaled straight-line distance", () => {
  const { nodes, edges } = EXAMPLE_ASTAR_GRAPH;
  assert.equal(computeAStarScale(nodes, edges), 1 / 50);
});

test("A* heuristic is admissible: h never exceeds the true remaining cost", () => {
  for (const graph of [EXAMPLE_GRAPH, EXAMPLE_GRAPH_4, EXAMPLE_ASTAR_GRAPH]) {
    const goal = graph.nodes.at(-1).id;
    const h = buildAStarSteps(
      graph.nodes,
      graph.edges,
      graph.nodes[0].id,
      goal,
    ).at(-1).markers.h;
    for (const n of graph.nodes) {
      const truth = buildDijkstraSteps(graph.nodes, graph.edges, n.id, goal).at(
        -1,
      ).markers.distances[goal];
      assert.ok(h[n.id] <= truth + 1e-9, `${n.id}: ${h[n.id]} > ${truth}`);
    }
  }
});

test("A* reports unreachable goals, and rejects bad input", () => {
  const nodes = [
    { id: "A", x: 0, y: 0 },
    { id: "B", x: 100, y: 0 },
  ];
  const none = buildAStarSteps(nodes, [], "A", "B").at(-1);
  assert.equal(none.outcome, "no-path");
  assert.equal(none.markers.success, false);
  assert.equal(
    buildAStarSteps(nodes, [edge("A", "B", -1)], "A", "B").at(-1).status,
    "Error",
  );
  assert.equal(buildAStarSteps(nodes, [], "A", "Z").at(-1).status, "Error");
  assert.equal(buildAStarSteps(nodes, [], "Q", "B").at(-1).status, "Error");
});

test("new graph algorithms have source anchors for every emitted event", () => {
  const runs = {
    "topological-sort": buildTopologicalSortSteps(
      EXAMPLE_CYCLIC_GRAPH.nodes,
      EXAMPLE_CYCLIC_GRAPH.edges,
    ),
    astar: buildAStarSteps(
      EXAMPLE_ASTAR_GRAPH.nodes,
      EXAMPLE_ASTAR_GRAPH.edges,
      "A",
      "G",
    ),
  };
  for (const [slug, steps] of Object.entries(runs)) {
    const { anchors } = educationalSource(algorithmMap[slug]);
    for (const step of steps)
      assert.ok(anchors[step.event], `${slug}: ${step.event}`);
  }
});
