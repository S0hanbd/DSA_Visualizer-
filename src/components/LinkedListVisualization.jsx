import { useId, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { listOrder } from "../logic/linkedListTrace.js";
import {
  listLayoutMetrics,
  projectListPosition,
  referenceGeometry,
  stackPosition,
  stackReferenceGeometry,
  STACK_PITCH,
  referencePath as pathFor,
  pointOnReference as point,
} from "../logic/linkedListLayout.js";

const mix = (a, b, t) => a + (b - a) * t;

function ExternalReference({ label, position, offset, marker }) {
  const x = position.x + offset;
  return (
    <g className="list-external-reference">
      <text x={x} y={position.y - 23} textAnchor="middle">
        {label}
      </text>
      <path
        d={`M${x} ${position.y - 17} L${x} ${position.y - 2}`}
        markerEnd={`url(#${marker})`}
      />
    </g>
  );
}

function ListNode({
  node,
  position,
  width,
  doubly,
  reachableIndex,
  step,
  opacity,
  originalIndex,
  stack,
}) {
  const isNew = step.newNode === node.id,
    removing = step.removing === node.id;
  const found = step.found === node.id,
    current = step.variables.current === node.id;
  const changed = (field) =>
    step.changed?.id === node.id &&
    step.changed.field === field &&
    !step.changed.traversal;
  const dataX = doubly ? 52 : 0,
    dataWidth = width - (doubly ? 104 : 52);
  const stateLabel = removing
    ? "Removing"
    : found
      ? "Found"
      : isNew
        ? "New node"
        : "";
  return (
    <g
      transform={`translate(${position.x} ${position.y})`}
      opacity={opacity}
      data-node-id={node.id}
      data-node-value={node.value}
      data-node-index={reachableIndex}
      data-node-x={position.x}
      data-node-y={position.y}
      className={`list-node ${isNew ? "is-new" : ""} ${removing ? "is-removing" : ""} ${found ? "is-found" : ""} ${current ? "is-current" : ""}`}
    >
      <rect className="list-node-surface" width={width} height="76" rx="11" />
      {doubly && (
        <>
          <rect
            className={`list-field prev ${changed("prev") ? "changed" : ""}`}
            x="1"
            y="1"
            width="50"
            height="74"
            rx="10"
          />
          <line className="list-compartment" x1="52" y1="0" x2="52" y2="76" />
          <text
            className="list-field-label prev"
            x="25"
            y="23"
            textAnchor="middle"
          >
            PREV
          </text>
          <circle className="list-port prev" cx="24" cy="49" r="4" />
        </>
      )}
      <text
        className="list-field-label"
        x={dataX + dataWidth / 2}
        y="23"
        textAnchor="middle"
      >
        DATA
      </text>
      <text
        className="list-node-value"
        x={dataX + dataWidth / 2}
        y="55"
        textAnchor="middle"
      >
        {node.value}
      </text>
      <rect
        className={`list-field next ${changed("next") ? "changed" : ""}`}
        x={width - 51}
        y="1"
        width="50"
        height="74"
        rx="10"
      />
      <line
        className="list-compartment"
        x1={width - 52}
        y1="0"
        x2={width - 52}
        y2="76"
      />
      <text
        className="list-field-label next"
        x={width - 26}
        y="23"
        textAnchor="middle"
      >
        NEXT
      </text>
      <circle className="list-port next" cx={width - 24} cy="49" r="4" />
      {stateLabel && (
        <text
          className="list-node-state"
          x={width / 2}
          y="-10"
          textAnchor="middle"
        >
          {isNew && !removing && !found
            ? `${stateLabel} · ${reachableIndex >= 0 ? `[${reachableIndex}]` : "Not connected"}`
            : stateLabel}
        </text>
      )}
      {!(isNew && !removing && !found) && (
        <text
          className="list-index"
          x={stack ? width + 12 : width / 2}
          y={stack ? 44 : 97}
          textAnchor={stack ? "start" : "middle"}
        >
          {reachableIndex >= 0
            ? `[${reachableIndex}]`
            : `Original index [${originalIndex}]`}
        </text>
      )}
    </g>
  );
}

/** Nodes, ports, variables and edges share coordinates interpolated by ONE playback clock. */
export default function LinkedListVisualization({
  step,
  previousStep = step,
  progress = 1,
  // A stack is a singly linked list read from its head: label it TOP and drop TAIL.
  stack = false,
}) {
  const id = useId().replace(/:/g, ""),
    reduce = useReducedMotion();
  const graph = step.graph,
    before = previousStep.graph,
    doubly = graph.variant === "doubly";
  const width = doubly ? 184 : 136;
  const viewport = useRef(null);
  const [availableWidth, setAvailableWidth] = useState(640);
  useLayoutEffect(() => {
    const element = viewport.current;
    const measure = () => setAvailableWidth(Math.floor(element.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const metrics = listLayoutMetrics(availableWidth, width);
  const raw = reduce ? 1 : progress,
    t = raw * raw * (3 - 2 * raw);
  const order = listOrder(graph),
    previousOrder = listOrder(before);
  const allIds = [
    ...new Set([...Object.keys(before.nodes), ...Object.keys(graph.nodes)]),
  ];
  const positions = {};
  // Stack: reserve the allocation row above the top only while a push is pending.
  const stackShift = (s) =>
    Object.values(s.layout).some((l) => l.lane < 0) ? STACK_PITCH : 0;
  const layoutPosition = (layout, s) =>
    stack
      ? stackPosition(layout, metrics, stackShift(s))
      : projectListPosition(layout, metrics);
  allIds.forEach((nodeId) => {
    const target = step.layout[nodeId] ??
      previousStep.layout[nodeId] ?? { slot: 0, lane: 0 };
    const old = previousStep.layout[nodeId] ?? target;
    const a = layoutPosition(old, previousStep),
      b = layoutPosition(target, step);
    positions[nodeId] = {
      x: mix(a.x, b.x, t),
      y:
        mix(a.y, b.y, t) +
        (!before.nodes[nodeId]
          ? (1 - t) * -12
          : !graph.nodes[nodeId]
            ? t * (stack ? -12 : 12)
            : 0),
    };
  });
  const canvasWidth = metrics.canvasWidth;
  const lowestNode = Math.max(
    144,
    ...Object.values(positions).map((position) => position.y),
  );
  const canvasHeight = stack
    ? Math.max(210, lowestNode + 76 + 64)
    : Math.max(350, lowestNode + 216);
  const isReturn = (source, target, field) => {
    if (field !== "next" || graph.variant !== "circular" || !target)
      return false;
    const fromLayout = step.layout[source] ?? previousStep.layout[source];
    const toLayout = step.layout[target] ?? previousStep.layout[target];
    return (
      source === target ||
      (source === graph.tail && target === graph.head) ||
      (fromLayout && toLayout && toLayout.slot < fromLayout.slot)
    );
  };
  const routeReference = (source, target, field) =>
    stack
      ? stackReferenceGeometry(positions[source], positions[target], width)
      : referenceGeometry(positions[source], positions[target], field, width, {
          canvasWidth,
          returnEdge: isReturn(source, target, field),
          returnY: lowestNode + 172,
        });
  // A pending node above the head links down-left across the head's centre, so the
  // HEAD label moves right to stay clear of that curve.
  const headUnderPending =
    Boolean(step.newNode) &&
    graph.head !== step.newNode &&
    (step.layout[step.newNode]?.lane ?? 0) < 0 &&
    step.layout[step.newNode]?.slot === step.layout[graph.head]?.slot;
  // When HEAD already names the pending node, keep it clear of the "New node" caption.
  const headOnPending =
    Boolean(step.newNode) &&
    graph.head === step.newNode &&
    (step.layout[step.newNode]?.lane ?? 0) < 0;
  const lastNext = graph.nodes[order.at(-1)]?.next;
  const terminal = !lastNext
    ? "NULL"
    : lastNext === graph.head
      ? "HEAD"
      : `${graph.nodes[lastNext].value} (cycle)`;
  const top = stack ? "TOP" : "HEAD";
  const chain = order.length
    ? `${top} → ${order.map((nodeId) => graph.nodes[nodeId].value).join(" → ")} → ${terminal}`
    : `${top} → NULL`;
  const summary = stack
    ? chain
    : `${chain}; TAIL → ${graph.nodes[graph.tail]?.value ?? "NULL"}`;
  const travel =
    step.changed?.traversal && raw < 1 && positions[step.changed.id]
      ? point(
          routeReference(step.changed.id, step.changed.to, step.changed.field),
          t,
        )
      : null;
  const changed = step.changed;
  const oldEdge =
    !changed?.traversal &&
    raw < 0.95 &&
    changed?.id !== "external" &&
    positions[changed?.id] &&
    ["next", "prev"].includes(changed?.field) &&
    changed.from !== changed.to
      ? routeReference(changed.id, changed.from, changed.field)
      : null;
  return (
    <section className="list-visualization" aria-label="Linked list diagram">
      <p className="sr-only" data-testid="list-summary">
        {summary}. {doubly ? "PREV references provide backward traversal." : ""}{" "}
        {step.newNode && !order.includes(step.newNode)
          ? `Detached new node: ${graph.nodes[step.newNode]?.value}.`
          : ""}
      </p>
      <div
        className="list-diagram-scroll"
        ref={viewport}
        role="group"
        tabIndex={0}
        aria-label={
          stack
            ? "Node canvas. The stack grows downward from the top."
            : "Node canvas. The chain continues on the next row when needed."
        }
      >
        <svg
          className="list-diagram"
          width={canvasWidth}
          height={canvasHeight}
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          data-columns={metrics.columns}
          aria-hidden="true"
          data-progress={raw.toFixed(3)}
        >
          <defs>
            {["next", "prev", "external", "old"].map((kind) => (
              <marker
                key={kind}
                id={`${id}-${kind}`}
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto-start-reverse"
                viewBox="0 0 8 8"
              >
                <path
                  d="M0 0 L8 4 L0 8 Z"
                  className={`list-arrowhead ${kind}`}
                />
              </marker>
            ))}
          </defs>
          {!allIds.length && (
            <g className="list-empty">
              <text
                x={stack ? canvasWidth / 2 : metrics.gutter}
                y={stack ? 130 : 207}
                textAnchor={stack ? "middle" : "start"}
                className="list-empty-hint"
              >
                <tspan x={stack ? canvasWidth / 2 : metrics.gutter}>
                  {stack ? "An empty stack is ready" : "An empty list is ready"}
                </tspan>
                <tspan x={stack ? canvasWidth / 2 : metrics.gutter} dy="23">
                  {stack ? "for its first push." : "for its first insertion."}
                </tspan>
              </text>
            </g>
          )}
          {allIds.map((nodeId) => {
            const node = graph.nodes[nodeId] ?? before.nodes[nodeId];
            const opacity = !graph.nodes[nodeId]
              ? 1 - t
              : !before.nodes[nodeId]
                ? t
                : 1;
            return (
              <ListNode
                key={nodeId}
                node={node}
                position={positions[nodeId]}
                width={width}
                doubly={doubly}
                reachableIndex={order.indexOf(nodeId)}
                originalIndex={
                  step.originalIndexes?.[nodeId] ??
                  previousOrder.indexOf(nodeId)
                }
                step={step}
                opacity={opacity}
                stack={stack}
              />
            );
          })}
          {Object.values(graph.nodes).flatMap((node) =>
            (doubly ? ["next", "prev"] : ["next"]).map((field) => {
              const target = node[field],
                points = routeReference(node.id, target, field);
              const returnEdge = isReturn(node.id, target, field);
              const active =
                changed?.id === node.id && changed?.field === field;
              return (
                <g
                  key={`${node.id}-${field}`}
                  className={`list-edge ${field} ${active ? "active" : ""} ${order.includes(node.id) ? "" : "detached"}`}
                  data-edge-source={node.id}
                  data-edge-field={field}
                  data-edge-target={target ?? "NULL"}
                >
                  <path
                    d={pathFor(points)}
                    fill="none"
                    markerEnd={`url(#${id}-${field})`}
                    data-start-x={points.start.x}
                    data-start-y={points.start.y}
                  />
                  {!target && (
                    <text
                      x={points.end.x + (field === "prev" ? -8 : 8)}
                      y={points.end.y + 4}
                      textAnchor={field === "prev" ? "end" : "start"}
                      className="list-null"
                    >
                      NULL
                    </text>
                  )}
                  {returnEdge && (
                    <text
                      x={points.label.x}
                      y={points.label.y}
                      textAnchor="middle"
                      className="list-return-label"
                    >
                      {node.id === graph.tail && target === graph.head
                        ? "tail.next → head"
                        : "NEXT return reference"}
                    </text>
                  )}
                </g>
              );
            }),
          )}
          {oldEdge && (
            <g className="list-previous-edge" opacity={1 - t}>
              <path
                d={pathFor(oldEdge)}
                fill="none"
                markerEnd={`url(#${id}-old)`}
              />
              <text
                // Vertical stack edges run through the centred spot, so the label sits to their right.
                x={
                  stack
                    ? point(oldEdge, 0.5).x + 14
                    : Math.max(
                        80,
                        Math.min(canvasWidth - 80, point(oldEdge, 0.5).x),
                      )
                }
                y={point(oldEdge, 0.5).y + (stack ? 4 : -9)}
                textAnchor={stack ? "start" : "middle"}
              >
                Previous reference
              </text>
            </g>
          )}
          {(stack ? ["head"] : ["head", "tail"]).map((name, i) =>
            stack && graph[name] && positions[graph[name]] ? (
              <g key={name} className="list-external-reference">
                <text
                  x={positions[graph[name]].x - 46}
                  y={positions[graph[name]].y + 43}
                  textAnchor="middle"
                >
                  {top}
                </text>
                <path
                  d={`M${positions[graph[name]].x - 26} ${positions[graph[name]].y + 38} L${positions[graph[name]].x - 3} ${positions[graph[name]].y + 38}`}
                  markerEnd={`url(#${id}-external)`}
                />
              </g>
            ) : graph[name] && positions[graph[name]] ? (
              <ExternalReference
                key={name}
                label={name === "head" ? top : "TAIL"}
                position={positions[graph[name]]}
                offset={
                  graph.head === graph.tail && !stack
                    ? name === "head"
                      ? 38
                      : width - 35
                    : name === "head" && headUnderPending
                      ? width - 14
                      : name === "head" && headOnPending
                        ? width - 14
                        : width / 2
                }
                marker={`${id}-external`}
              />
            ) : (
              <text
                key={name}
                className="list-empty"
                x={stack ? canvasWidth / 2 : metrics.gutter}
                y={stack ? 70 : 110 + i * 34}
                textAnchor={stack ? "middle" : undefined}
              >
                {name === "head" ? top : "TAIL"} → NULL
              </text>
            ),
          )}
          {Object.entries(step.variables).map(([name, nodeId]) =>
            nodeId &&
            positions[nodeId] &&
            !(name === "current" && travel) &&
            name !== "newNode" ? (
              <g key={name} className={`list-variable ${name}`}>
                <text
                  x={positions[nodeId].x + width / 2}
                  y={positions[nodeId].y + (name === "previous" ? 134 : 116)}
                  textAnchor="middle"
                >
                  {name}
                </text>
              </g>
            ) : null,
          )}
          {Object.hasOwn(step.variables, "current") &&
            !step.variables.current && (
              <text
                className="list-variable current"
                x={metrics.gutter}
                y={canvasHeight - 14}
              >
                current → NULL
              </text>
            )}
          {travel && (
            <g className="list-traveller">
              <circle cx={travel.x} cy={travel.y} r="5" />
              <text x={travel.x} y={travel.y - 12} textAnchor="middle">
                {step.variables.previous === step.changed.to &&
                !Object.hasOwn(step.variables, "current")
                  ? "previous"
                  : "current"}
              </text>
            </g>
          )}
        </svg>
      </div>
      <div className="list-legend">
        <span>
          <i className="next" />
          NEXT reference
        </span>
        {doubly && (
          <span>
            <i className="prev" />
            PREV reference
          </span>
        )}
        <span>
          <i className="current" />
          Named traversal pointer
        </span>
        <span>Indexes show order from {top}</span>
        {!stack &&
          Object.values(positions).some((position) => position.y > 300) && (
            <span>Follow NEXT to continue on the next row</span>
          )}
      </div>
    </section>
  );
}
