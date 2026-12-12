import { validateGraph, errorSteps } from "./validation.js";
// A new node's canvas spot: the click's position, or a random one.
export function nodePosition(x, y) {
  return {
    x: typeof x === "number" ? x : Math.floor(Math.random() * 600) + 100,
    y: typeof y === "number" ? y : Math.floor(Math.random() * 400) + 100,
  };
}

export const EXAMPLE_GRAPH = {
  nodes: [
    { id: "A", x: 200, y: 300 },
    { id: "B", x: 400, y: 200 },
    { id: "C", x: 400, y: 400 },
    { id: "D", x: 600, y: 200 },
    { id: "E", x: 600, y: 400 },
    { id: "F", x: 800, y: 300 },
  ],
  edges: [
    { source: "A", target: "B", weight: 4 },
    { source: "A", target: "C", weight: 5 },
    { source: "B", target: "C", weight: 11 },
    { source: "B", target: "D", weight: 9 },
    { source: "C", target: "E", weight: 3 },
    { source: "D", target: "E", weight: 13 },
    { source: "D", target: "F", weight: 2 },
    { source: "E", target: "F", weight: 6 },
  ],
};

export const EXAMPLE_GRAPH_2 = {
  nodes: [
    { id: "A", x: 200, y: 300 },
    { id: "B", x: 400, y: 150 },
    { id: "C", x: 400, y: 450 },
    { id: "D", x: 600, y: 150 },
    { id: "E", x: 600, y: 450 },
  ],
  edges: [
    { source: "A", target: "B", weight: 10 },
    { source: "A", target: "C", weight: 3 },
    { source: "B", target: "C", weight: 1 },
    { source: "B", target: "D", weight: 2 },
    { source: "C", target: "D", weight: 8 },
    { source: "C", target: "E", weight: 2 },
    { source: "E", target: "D", weight: 7 },
  ],
};

export const EXAMPLE_GRAPH_3 = {
  nodes: [
    { id: "S", x: 150, y: 300 },
    { id: "A", x: 350, y: 200 },
    { id: "B", x: 350, y: 400 },
    { id: "C", x: 550, y: 100 },
    { id: "D", x: 550, y: 300 },
    { id: "E", x: 550, y: 500 },
    { id: "T", x: 750, y: 300 },
  ],
  edges: [
    { source: "S", target: "A", weight: 2 },
    { source: "S", target: "B", weight: 5 },
    { source: "A", target: "C", weight: 1 },
    { source: "A", target: "D", weight: 3 },
    { source: "B", target: "D", weight: 1 },
    { source: "B", target: "E", weight: 6 },
    { source: "C", target: "T", weight: 4 },
    { source: "D", target: "T", weight: 2 },
    { source: "E", target: "T", weight: 1 },
  ],
};

export const EXAMPLE_GRAPH_4 = {
  nodes: [
    { id: "A", x: 100, y: 150 },
    { id: "B", x: 250, y: 100 },
    { id: "C", x: 200, y: 300 },
    { id: "D", x: 150, y: 450 },
    { id: "E", x: 400, y: 150 },
    { id: "F", x: 350, y: 350 },
    { id: "G", x: 300, y: 550 },
    { id: "H", x: 550, y: 100 },
    { id: "I", x: 500, y: 250 },
    { id: "J", x: 650, y: 350 },
    { id: "K", x: 450, y: 450 },
    { id: "L", x: 550, y: 600 },
    { id: "M", x: 700, y: 150 },
    { id: "N", x: 800, y: 300 },
    { id: "O", x: 750, y: 500 },
  ],
  edges: [
    { source: "A", target: "B", weight: 3 },
    { source: "A", target: "C", weight: 6 },
    { source: "B", target: "E", weight: 5 },
    { source: "C", target: "B", weight: 2 },
    { source: "C", target: "F", weight: 4 },
    { source: "C", target: "D", weight: 7 },
    { source: "D", target: "G", weight: 4 },
    { source: "E", target: "H", weight: 2 },
    { source: "E", target: "I", weight: 8 },
    { source: "F", target: "E", weight: 3 },
    { source: "F", target: "I", weight: 2 },
    { source: "F", target: "K", weight: 5 },
    { source: "G", target: "F", weight: 6 },
    { source: "G", target: "L", weight: 3 },
    { source: "H", target: "M", weight: 4 },
    { source: "I", target: "H", weight: 1 },
    { source: "I", target: "J", weight: 7 },
    { source: "K", target: "I", weight: 3 },
    { source: "K", target: "L", weight: 2 },
    { source: "K", target: "O", weight: 6 },
    { source: "J", target: "M", weight: 2 },
    { source: "J", target: "N", weight: 5 },
    { source: "J", target: "O", weight: 3 },
    { source: "M", target: "N", weight: 1 },
    { source: "L", target: "O", weight: 7 },
    { source: "N", target: "O", weight: 4 },
  ],
};

const dist = (v) => (v === Infinity ? "∞" : v);

function generateDijkstraSteps(nodes, edges, startId, endId) {
  const steps = [];
  const push = (explanation, status, event, markers = {}) => {
    markers.distances = { ...distances };
    markers.parents = { ...previous };
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone(markers), // Deep copy
    });
  };

  const distances = {};
  const previous = {};
  const unvisited = new Set();
  const graph = {};

  // Initialize data structures
  nodes.forEach((n) => {
    distances[n.id] = Infinity;
    previous[n.id] = null;
    unvisited.add(n.id);
    graph[n.id] = [];
  });

  distances[startId] = 0;

  // Build adjacency list for undirected graph
  edges.forEach((e) => {
    graph[e.source].push({ target: e.target, weight: e.weight });
    graph[e.target].push({ target: e.source, weight: e.weight }); // Undirected
  });

  push(
    `Start at ${startId}. Its distance is 0 and every other node is ∞.`,
    "Initialize",
    "start",
    {
      activeNode: startId,
    },
  );

  while (unvisited.size > 0) {
    // Find node with minimum distance
    let currentId = null;
    let minDistance = Infinity;
    for (const nodeId of unvisited) {
      if (distances[nodeId] < minDistance) {
        minDistance = distances[nodeId];
        currentId = nodeId;
      }
    }

    if (currentId === null || minDistance === Infinity) {
      push(
        `Every reachable node is visited. ${endId} cannot be reached from ${startId}.`,
        "Complete",
        "complete",
        {
          success: false,
          distances: { ...distances },
        },
      );
      break;
    }

    push(
      `Visit ${currentId}. It has the smallest distance so far: ${minDistance}.`,
      "Visiting",
      "select",
      {
        activeNode: currentId,
        visited: [...nodes.map((n) => n.id).filter((id) => !unvisited.has(id))],
      },
    );

    if (currentId === endId) {
      push(
        `${endId} is the closest node left, so its distance ${minDistance} is final.`,
        "Path Found",
        "visit",
        {
          activeNode: currentId,
          visited: [
            ...nodes.map((n) => n.id).filter((id) => !unvisited.has(id)),
            currentId,
          ],
        },
      );
      break;
    }

    unvisited.delete(currentId);
    const neighbors = graph[currentId] || [];

    for (const neighbor of neighbors) {
      if (!unvisited.has(neighbor.target)) continue;

      const alt = distances[currentId] + neighbor.weight;
      push(
        `Try ${neighbor.target} through ${currentId}: ${distances[currentId]} + ${neighbor.weight} = ${alt}. ${neighbor.target} is ${dist(distances[neighbor.target])} so far.`,
        "Checking Edge",
        "compare",
        {
          activeNode: currentId,
          activeEdge: { source: currentId, target: neighbor.target },
          checkingNode: neighbor.target,
          visited: [
            ...nodes.map((n) => n.id).filter((id) => !unvisited.has(id)),
          ],
        },
      );

      if (alt < distances[neighbor.target]) {
        const old = distances[neighbor.target];
        distances[neighbor.target] = alt;
        previous[neighbor.target] = currentId;
        push(
          `${neighbor.target} gets a shorter route. Its distance drops from ${dist(old)} to ${alt} through ${currentId}.`,
          "Update Distance",
          "relax",
          {
            activeNode: currentId,
            updatedNode: neighbor.target,
            visited: [
              ...nodes.map((n) => n.id).filter((id) => !unvisited.has(id)),
            ],
          },
        );
      }
    }
  }

  // Construct Path
  const path = [];
  let curr = endId;
  let hasPath = false;
  if (Number.isFinite(distances[endId])) {
    hasPath = true;
    const seen = new Set();
    while (curr != null && !seen.has(curr)) {
      seen.add(curr);
      path.unshift(curr);
      curr = previous[curr];
    }
  }

  if (hasPath && path.includes(endId)) {
    push(
      `Shortest path: ${path.join(" → ")}, total distance ${distances[endId]}.`,
      "Done",
      "path",
      {
        success: true,
        path: path,
        visited: nodes
          .map((n) => n.id)
          .filter((id) => !unvisited.has(id) || path.includes(id)),
      },
    );
  } else if (!hasPath) {
    push(`No path from ${startId} to ${endId}.`, "Failed", "complete", {
      success: false,
    });
  }

  return steps;
}

function generateBfsSteps(nodes, edges, startId, endId) {
  const steps = [];
  const push = (explanation, status, event, markers = {}) => {
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone(markers),
    });
  };

  if (!nodes.find((n) => n.id === startId))
    return [
      { status: "Error", explanation: "Start node not found.", markers: {} },
    ];

  push(`Start at ${startId}. Put it in the queue.`, "Init", "start", {
    activeNode: startId,
  });

  const adjacency = Object.fromEntries(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    adjacency[e.source].push({ id: e.target, weight: e.weight });
    adjacency[e.target].push({ id: e.source, weight: e.weight });
  }
  const visited = new Set();
  const queue = [startId];
  visited.add(startId);
  const path = [];
  const distances = { [startId]: 0 };
  const parent = {};

  while (queue.length > 0) {
    const current = queue.shift();
    push(`Take ${current} off the queue and visit it.`, "Visiting", "visit", {
      activeNode: current,
      visited: Array.from(visited),
    });

    if (current === endId) {
      // Reconstruct path
      let curr = endId;
      while (curr !== undefined) {
        path.unshift(curr);
        curr = parent[curr];
      }
      push(`Found ${endId}. Path: ${path.join(" → ")}.`, "Done", "complete", {
        activeNode: current,
        visited: Array.from(visited),
        path,
        distances,
      });
      return steps;
    }

    // Get neighbors
    const neighbors = [...adjacency[current]];

    for (const neighbor of neighbors) {
      push(
        `Look at ${neighbor.id}, a neighbor of ${current}.`,
        "Checking",
        "compare",
        {
          activeNode: current,
          checkingNode: neighbor.id,
          visited: Array.from(visited),
          activeEdge: { source: current, target: neighbor.id },
        },
      );

      if (!visited.has(neighbor.id)) {
        visited.add(neighbor.id);
        queue.push(neighbor.id);
        distances[neighbor.id] = distances[current] + 1;
        parent[neighbor.id] = current;
        push(
          `${neighbor.id} is new. Add it to the queue.`,
          "Enqueue",
          "insert",
          {
            activeNode: current,
            updatedNode: neighbor.id,
            visited: Array.from(visited),
          },
        );
      } else {
        push(
          `${neighbor.id} was already seen. Skip it.`,
          "Skipping",
          "compare",
          {
            activeNode: current,
            checkingNode: neighbor.id,
            visited: Array.from(visited),
          },
        );
      }
    }
  }

  push(`The queue is empty. ${endId} was not reachable.`, "Done", "complete", {
    visited: Array.from(visited),
  });
  return steps;
}

function generateDfsSteps(nodes, edges, startId, endId) {
  const steps = [];
  const push = (explanation, status, event, markers = {}) => {
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone(markers),
    });
  };

  if (!nodes.find((n) => n.id === startId))
    return [
      { status: "Error", explanation: "Start node not found.", markers: {} },
    ];

  push(`Start at ${startId}. Put it on the stack.`, "Init", "start", {
    activeNode: startId,
  });

  const adjacency = Object.fromEntries(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    adjacency[e.source].push({ id: e.target, weight: e.weight });
    adjacency[e.target].push({ id: e.source, weight: e.weight });
  }
  const visited = new Set();
  const stack = [startId];
  const parent = {};
  const path = [];

  while (stack.length > 0) {
    const current = stack.pop();

    if (!visited.has(current)) {
      visited.add(current);
      push(`Pop ${current} from the stack and visit it.`, "Visiting", "visit", {
        activeNode: current,
        visited: Array.from(visited),
      });

      if (current === endId) {
        let curr = endId;
        while (curr !== undefined) {
          path.unshift(curr);
          curr = parent[curr];
        }
        push(`Found ${endId}. Path: ${path.join(" → ")}.`, "Done", "complete", {
          activeNode: current,
          visited: Array.from(visited),
          path,
        });
        return steps;
      }

      const neighbors = [...adjacency[current]];

      // Push neighbors in reverse so left-most is visited first usually
      neighbors.reverse();

      for (const neighbor of neighbors) {
        push(
          `Look at ${neighbor.id}, a neighbor of ${current}.`,
          "Checking",
          "compare",
          {
            activeNode: current,
            checkingNode: neighbor.id,
            visited: Array.from(visited),
            activeEdge: { source: current, target: neighbor.id },
          },
        );
        if (!visited.has(neighbor.id)) {
          stack.push(neighbor.id);
          parent[neighbor.id] = current;
          push(
            `${neighbor.id} is new. Push it on the stack.`,
            "Push",
            "insert",
            {
              activeNode: current,
              updatedNode: neighbor.id,
              visited: Array.from(visited),
            },
          );
        } else {
          push(
            `${neighbor.id} was already visited. Skip it.`,
            "Skipping",
            "compare",
            {
              activeNode: current,
              checkingNode: neighbor.id,
              visited: Array.from(visited),
            },
          );
        }
      }
    } else {
      push(
        `Pop ${current}. It was already visited, so skip it.`,
        "Skipping",
        "visit",
        {
          visited: Array.from(visited),
        },
      );
    }
  }

  push(`The stack is empty. ${endId} was not reachable.`, "Done", "complete", {
    visited: Array.from(visited),
  });
  return steps;
}

function generatePrimSteps(nodes, edges, startId) {
  const steps = [],
    used = new Set(),
    mstEdges = [],
    key = Object.fromEntries(nodes.map((n) => [n.id, Infinity])),
    parent = {};
  key[startId] = 0;
  const adj = Object.fromEntries(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    adj[e.source].push({ id: e.target, weight: e.weight });
    adj[e.target].push({ id: e.source, weight: e.weight });
  }
  const push = (status, explanation, event, markers = {}) =>
    steps.push({
      status,
      explanation,
      event,
      markers: structuredClone({ visited: [...used], mstEdges, ...markers }),
    });
  push("Init", `Start the tree at ${startId}.`, "start");
  for (let pass = 0; pass < nodes.length; pass++) {
    let u = null;
    for (const node of nodes)
      if (!used.has(node.id) && (u === null || key[node.id] < key[u]))
        u = node.id;
    if (u === null || !Number.isFinite(key[u])) break;
    used.add(u);
    if (parent[u] !== undefined)
      mstEdges.push({ source: parent[u], target: u });
    push(
      "Visiting",
      parent[u] === undefined
        ? `Add ${u} to the tree.`
        : `Add ${u} to the tree through ${parent[u]}. The edge costs ${key[u]}.`,
      "visit",
      { activeNode: u },
    );
    for (const neighbor of adj[u]) {
      push(
        "Checking",
        `Check edge ${u}-${neighbor.id}, cost ${neighbor.weight}.`,
        "compare",
        {
          activeNode: u,
          checkingNode: neighbor.id,
          activeEdge: { source: u, target: neighbor.id },
        },
      );
      if (!used.has(neighbor.id) && neighbor.weight < key[neighbor.id]) {
        const old = key[neighbor.id];
        key[neighbor.id] = neighbor.weight;
        parent[neighbor.id] = u;
        push(
          "Update",
          `The cheapest edge to ${neighbor.id} drops from ${dist(old)} to ${neighbor.weight}, through ${u}.`,
          "relax",
          { updatedNode: neighbor.id },
        );
      }
    }
  }
  push(
    "Done",
    used.size === nodes.length
      ? "The minimum spanning tree is complete."
      : "The graph is disconnected, so only the start component is spanned.",
    "complete",
    { connected: used.size === nodes.length },
  );
  return steps;
}

function generateKruskalSteps(nodes, edges) {
  const steps = [];
  const push = (explanation, status, event, markers = {}) => {
    markers.hideUnused = true;
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone(markers),
    });
  };

  if (nodes.length === 0)
    return [{ status: "Error", explanation: "Graph is empty.", markers: {} }];

  const sortedEdges = [...edges].sort((a, b) => a.weight - b.weight);
  const sortedEdgesStr = sortedEdges
    .map((e) => `${e.source}-${e.target} (${e.weight})`)
    .join(", ");

  push(`Sort the edges by weight: ${sortedEdgesStr}.`, "Init", "start", {});

  const mstEdges = [];
  let totalCost = 0;

  // Disjoint Set Union (DSU) implementation
  const parent = {};
  const rank = {};
  nodes.forEach((n) => {
    parent[n.id] = n.id;
    rank[n.id] = 0;
  });

  const find = (i) => {
    if (parent[i] === i) return i;
    return (parent[i] = find(parent[i]));
  };

  const union = (i, j) => {
    const rootI = find(i);
    const rootJ = find(j);
    if (rootI !== rootJ) {
      if (rank[rootI] < rank[rootJ]) {
        parent[rootI] = rootJ;
      } else if (rank[rootI] > rank[rootJ]) {
        parent[rootJ] = rootI;
      } else {
        parent[rootJ] = rootI;
        rank[rootI]++;
      }
      return true;
    }
    return false;
  };

  for (const edge of sortedEdges) {
    if (mstEdges.length === nodes.length - 1) break;

    push(
      `Check edge ${edge.source}-${edge.target}, weight ${edge.weight}.`,
      "Checking",
      "compare",
      { activeEdge: { source: edge.source, target: edge.target }, mstEdges },
    );

    const root1 = find(edge.source);
    const root2 = find(edge.target);

    if (root1 !== root2) {
      union(root1, root2);
      mstEdges.push({ source: edge.source, target: edge.target });
      totalCost += edge.weight;
      push(
        `${edge.source}-${edge.target} joins two separate groups, so add it to the MST.`,
        "Update",
        "relax",
        { activeEdge: { source: edge.source, target: edge.target }, mstEdges },
      );
    } else {
      push(
        `${edge.source}-${edge.target} would close a cycle, so skip it.`,
        "Skipping",
        "compare",
        { activeEdge: { source: edge.source, target: edge.target }, mstEdges },
      );
    }
  }

  const connected = mstEdges.length === nodes.length - 1;
  push(
    connected
      ? `The MST is complete. Total weight: ${totalCost}.`
      : `The graph is disconnected, so this is a spanning forest. Total weight: ${totalCost}.`,
    "Done",
    "complete",
    { mstEdges, connected, totalCost },
  );
  return steps;
}

export function buildDijkstraSteps(nodes, edges, startId, endId) {
  try {
    validateGraph(nodes, edges, { startId, endId, nonnegative: true });
    return generateDijkstraSteps(nodes, edges, startId, endId);
  } catch (error) {
    return errorSteps(error);
  }
}

export function buildBfsSteps(nodes, edges, startId, endId) {
  try {
    validateGraph(nodes, edges, { startId, endId });
    return generateBfsSteps(nodes, edges, startId, endId);
  } catch (error) {
    return errorSteps(error);
  }
}

export function buildDfsSteps(nodes, edges, startId, endId) {
  try {
    validateGraph(nodes, edges, { startId, endId });
    return generateDfsSteps(nodes, edges, startId, endId);
  } catch (error) {
    return errorSteps(error);
  }
}

export function buildPrimSteps(nodes, edges, startId) {
  try {
    validateGraph(nodes, edges, { startId });
    return generatePrimSteps(nodes, edges, startId);
  } catch (error) {
    return errorSteps(error);
  }
}

export function buildKruskalSteps(nodes, edges) {
  try {
    validateGraph(nodes, edges, {});
    return generateKruskalSteps(nodes, edges);
  } catch (error) {
    return errorSteps(error);
  }
}

// Directed acyclic example for Kahn's topological sort (edge A -> B means A before B).
export const EXAMPLE_DAG = {
  nodes: [
    { id: "A", x: 150, y: 300 },
    { id: "B", x: 350, y: 150 },
    { id: "C", x: 350, y: 450 },
    { id: "D", x: 550, y: 150 },
    { id: "E", x: 550, y: 450 },
    { id: "F", x: 750, y: 300 },
  ],
  edges: [
    { source: "A", target: "B", weight: 1 },
    { source: "A", target: "C", weight: 1 },
    { source: "B", target: "D", weight: 1 },
    { source: "C", target: "D", weight: 1 },
    { source: "C", target: "E", weight: 1 },
    { source: "D", target: "F", weight: 1 },
    { source: "E", target: "F", weight: 1 },
  ],
};

// Same graph plus E -> C, which closes the cycle C -> E -> C.
export const EXAMPLE_CYCLIC_GRAPH = {
  nodes: EXAMPLE_DAG.nodes,
  edges: [...EXAMPLE_DAG.edges, { source: "E", target: "C", weight: 1 }],
};

// A* example: every weight is at least (pixel distance / 50), so the heuristic is admissible.
export const EXAMPLE_ASTAR_GRAPH = {
  nodes: [
    { id: "A", x: 100, y: 300 },
    { id: "B", x: 300, y: 150 },
    { id: "C", x: 300, y: 300 },
    { id: "D", x: 300, y: 450 },
    { id: "E", x: 500, y: 150 },
    { id: "F", x: 500, y: 450 },
    { id: "G", x: 700, y: 300 },
  ],
  edges: [
    { source: "A", target: "B", weight: 6 },
    { source: "A", target: "C", weight: 5 },
    { source: "A", target: "D", weight: 7 },
    { source: "B", target: "C", weight: 3 },
    { source: "C", target: "D", weight: 4 },
    { source: "B", target: "E", weight: 4 },
    { source: "C", target: "E", weight: 6 },
    { source: "C", target: "F", weight: 6 },
    { source: "D", target: "F", weight: 4 },
    { source: "E", target: "G", weight: 6 },
    { source: "F", target: "G", weight: 6 },
  ],
};

function generateTopologicalSteps(nodes, edges) {
  const steps = [];
  const ids = nodes.map((n) => n.id);
  const adjacency = Object.fromEntries(ids.map((id) => [id, []]));
  const indegree = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const e of edges) {
    adjacency[e.source].push(e.target);
    indegree[e.target] += 1;
  }
  const queue = [];
  const order = [];
  const push = (explanation, status, event, extra = {}) => {
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone({
        directed: true,
        indegrees: indegree,
        nodeLabels: Object.fromEntries(
          ids.map((id) => [id, `in ${indegree[id]}`]),
        ),
        queue,
        order,
        visited: [...order],
        openSet: [...queue],
        ...extra,
      }),
    });
  };

  push("Count the incoming edges of every node.", "Initialize", "start");
  for (const id of ids) if (indegree[id] === 0) queue.push(id);
  push(
    queue.length
      ? `Queue every node with no incoming edges: ${queue.join(", ")}.`
      : "No node is free of incoming edges, so the queue starts empty.",
    "Initialize",
    "start",
  );

  while (queue.length) {
    const current = queue.shift();
    order.push(current);
    push(
      `Take ${current} off the queue. Order so far: ${order.join(" → ")}.`,
      "Visiting",
      "visit",
      { activeNode: current },
    );
    for (const next of adjacency[current]) {
      push(
        `Remove edge ${current} → ${next}. ${next} had ${indegree[next]} incoming edge${indegree[next] === 1 ? "" : "s"}.`,
        "Checking Edge",
        "compare",
        {
          activeNode: current,
          checkingNode: next,
          activeEdge: { source: current, target: next },
        },
      );
      indegree[next] -= 1;
      const ready = indegree[next] === 0;
      if (ready) queue.push(next);
      push(
        ready
          ? `${next} has no incoming edges left. Add it to the queue.`
          : `${next} still has ${indegree[next]} incoming edge${indegree[next] === 1 ? "" : "s"}, so it waits.`,
        "Update",
        "relax",
        {
          activeNode: current,
          updatedNode: next,
          activeEdge: { source: current, target: next },
        },
      );
    }
  }

  if (order.length === nodes.length) {
    push(`Topological order: ${order.join(" → ")}.`, "Done", "complete", {
      success: true,
      outcome: "sorted",
    });
    steps.at(-1).outcome = "sorted";
  } else {
    const cycleNodes = ids.filter((id) => !order.includes(id));
    push(
      `Cycle detected: ${cycleNodes.join(", ")} never ran out of incoming edges, so there is no valid order.`,
      "Failed",
      "complete",
      { success: false, outcome: "cycle", cycleNodes },
    );
    steps.at(-1).outcome = "cycle";
  }
  return steps;
}

export function buildTopologicalSortSteps(nodes, edges) {
  try {
    validateGraph(nodes, edges, { directed: true });
    return generateTopologicalSteps(nodes, edges);
  } catch (error) {
    return errorSteps(error);
  }
}

/** Heuristic scale (cost per layout pixel): 1/50, lowered if any edge would make h overestimate. */
export function computeAStarScale(nodes, edges) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  let scale = 1 / 50;
  for (const e of edges) {
    const a = byId[e.source];
    const b = byId[e.target];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > 0) scale = Math.min(scale, e.weight / d);
  }
  return scale;
}

function generateAStarSteps(nodes, edges, startId, endId) {
  const steps = [];
  const ids = nodes.map((n) => n.id);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const scale = computeAStarScale(nodes, edges);
  const h = Object.fromEntries(
    ids.map((id) => [
      id,
      scale *
        Math.hypot(byId[id].x - byId[endId].x, byId[id].y - byId[endId].y),
    ]),
  );
  const graph = Object.fromEntries(ids.map((id) => [id, []]));
  for (const e of edges) {
    graph[e.source].push({ target: e.target, weight: e.weight });
    graph[e.target].push({ target: e.source, weight: e.weight });
  }
  const g = Object.fromEntries(ids.map((id) => [id, Infinity]));
  const parents = Object.fromEntries(ids.map((id) => [id, null]));
  const open = [];
  const closed = [];
  const f = (id) => g[id] + h[id];
  const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  const push = (explanation, status, event, extra = {}) => {
    const fValues = Object.fromEntries(ids.map((id) => [id, f(id)]));
    steps.push({
      explanation,
      status,
      event,
      markers: structuredClone({
        distances: g,
        parents,
        g,
        h,
        f: fValues,
        open,
        closed,
        openSet: [...open],
        visited: [...closed],
        heuristicScale: scale,
        nodeLabels: Object.fromEntries(
          ids.map((id) => [
            id,
            Number.isFinite(g[id])
              ? `${fmt(g[id])}+${fmt(h[id])}=${fmt(fValues[id])}`
              : `h ${fmt(h[id])}`,
          ]),
        ),
        ...extra,
      }),
    });
  };

  g[startId] = 0;
  open.push(startId);
  push(
    `Start at ${startId} and head for ${endId}. The open set is {${startId}}.`,
    "Initialize",
    "start",
    { activeNode: startId },
  );

  while (open.length) {
    let current = open[0];
    for (const id of open) {
      const better =
        f(id) < f(current) - 1e-9 ||
        (Math.abs(f(id) - f(current)) <= 1e-9 && h[id] < h[current]);
      if (better) current = id;
    }
    if (current === endId) {
      const path = [];
      const seen = new Set();
      for (let c = endId; c !== null && !seen.has(c); c = parents[c]) {
        seen.add(c);
        path.unshift(c);
      }
      push(
        `${endId} has the lowest f, ${fmt(f(current))}, so it is the goal. Path: ${path.join(" → ")}, cost ${g[endId]}.`,
        "Path Found",
        "path",
        { activeNode: endId, path, success: true, outcome: "path" },
      );
      steps.at(-1).outcome = "path";
      return steps;
    }
    push(
      `Pick ${current} from the open set. It has the lowest f: ${fmt(g[current])} + ${fmt(h[current])} = ${fmt(f(current))}.`,
      "Visiting",
      "select",
      { activeNode: current },
    );
    open.splice(open.indexOf(current), 1);
    if (!closed.includes(current)) closed.push(current);
    push(`Close ${current} and look at its neighbors.`, "Visiting", "visit", {
      activeNode: current,
    });
    for (const { target, weight } of graph[current]) {
      const tentative = g[current] + weight;
      const edgeMarker = { source: current, target };
      if (tentative < g[target]) {
        g[target] = tentative;
        parents[target] = current;
        const reopened = closed.indexOf(target);
        if (reopened >= 0) closed.splice(reopened, 1);
        if (!open.includes(target)) open.push(target);
        push(
          `Update ${target}: ${fmt(g[current])} + ${weight} = ${fmt(tentative)}, so f is ${fmt(f(target))}. Add it to the open set.`,
          "Update Distance",
          "relax",
          { activeNode: current, updatedNode: target, activeEdge: edgeMarker },
        );
      } else {
        push(
          `${target} would cost ${fmt(tentative)}, not better than ${fmt(g[target])}. Skip it.`,
          "Checking Edge",
          "compare",
          { activeNode: current, checkingNode: target, activeEdge: edgeMarker },
        );
      }
    }
  }
  push(
    `The open set is empty. There is no path from ${startId} to ${endId}.`,
    "Failed",
    "complete",
    { success: false, outcome: "no-path" },
  );
  steps.at(-1).outcome = "no-path";
  return steps;
}

export function buildAStarSteps(nodes, edges, startId, endId) {
  try {
    validateGraph(nodes, edges, { startId, endId, nonnegative: true });
    return generateAStarSteps(nodes, edges, startId, endId);
  } catch (error) {
    return errorSteps(error);
  }
}
