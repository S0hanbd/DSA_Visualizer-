import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

export default function GraphVisualization({
  nodes,
  edges,
  step,
  onCanvasClick,
  onNodePositionChange,
  directed = false,
}) {
  const containerRef = useRef(null);

  // Pan and Zoom State
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = useState(false);

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomSensitivity = 0.001;
    const delta = -e.deltaY * zoomSensitivity;
    setScale((prevScale) => Math.min(Math.max(0.2, prevScale + delta), 3));
  };

  const handlePointerDown = (e) => {
    // Only pan if it's the canvas background (not clicking a node)
    if (e.target.tagName !== "svg" && e.target.tagName !== "rect") return;
    setIsDragging(true);
    setHasMoved(false);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e) => {
    if (!isDragging && !draggingNodeId) return;

    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    if (draggingNodeId) {
      if (onNodePositionChange) {
        onNodePositionChange(draggingNodeId, dx / scale, dy / scale);
      }
    } else {
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        setHasMoved(true);
      }
    }
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = (e) => {
    if (draggingNodeId) {
      setDraggingNodeId(null);
      return;
    }
    if (isDragging && !hasMoved && onCanvasClick && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const svgX = (e.clientX - rect.left - pan.x) / scale;
      const svgY = (e.clientY - rect.top - pan.y) / scale;
      onCanvasClick({ x: svgX, y: svgY });
    }
    setIsDragging(false);
  };

  const handleNodePointerDown = (e, nodeId) => {
    e.stopPropagation();
    setDraggingNodeId(nodeId);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.addEventListener("wheel", handleWheel, { passive: false });
      return () => el.removeEventListener("wheel", handleWheel);
    }
  }, []);

  // Node coordinates are fixed pixels, so narrow canvases cut the graph off; shrink to fit, never enlarge.
  const fitToView = () => {
    const el = containerRef.current;
    if (!el || !nodes.length) return;
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;
    const pad = 50; // node radius plus the label under it
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const w = Math.max(...xs) + pad - minX;
    const h = Math.max(...ys) + pad - minY;
    if (minX >= 0 && minY >= 0 && minX + w <= width && minY + h <= height) {
      setScale(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const s = Math.min(1, width / w, height / h);
    setScale(s);
    setPan({
      x: (width - w * s) / 2 - minX * s,
      y: (height - h * s) / 2 - minY * s,
    });
  };

  // Refit when the node set changes (new example or added node), not while a node is dragged.
  const nodeIds = nodes.map((n) => n.id).join(",");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- depending on `nodes` would refit on every drag
  useEffect(fitToView, [nodeIds]);

  // Refit when the canvas itself resizes (sidebar toggle, window resize, phone rotation).
  const fitRef = useRef(fitToView);
  fitRef.current = fitToView;
  useEffect(() => {
    const observer = new ResizeObserver(() => fitRef.current());
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const markers = step?.markers || {};
  const activeNode = markers.activeNode;
  const checkingNode = markers.checkingNode;
  const updatedNode = markers.updatedNode;
  const path = markers.path || [];
  const mstEdges = markers.mstEdges || [];
  const visibleEdges = markers.visibleEdges || [];
  const visited = new Set(markers.visited || []);
  const openSet = new Set(markers.openSet || []);
  const nodeLabels = markers.nodeLabels;
  const activeEdge = markers.activeEdge; // { source, target }
  const hideUnused = markers.hideUnused || false;

  // Check if an edge is part of the final path or MST
  const isPathEdge = (source, target) => {
    if (path && path.length >= 2) {
      for (let i = 0; i < path.length - 1; i++) {
        if (
          (path[i] === source && path[i + 1] === target) ||
          (path[i] === target && path[i + 1] === source)
        ) {
          return true;
        }
      }
    }
    if (mstEdges && mstEdges.length > 0) {
      for (let edge of mstEdges) {
        if (
          (edge.source === source && edge.target === target) ||
          (edge.source === target && edge.target === source)
        ) {
          return true;
        }
      }
    }
    return false;
  };

  // Check if an edge is currently being evaluated
  const isCheckingEdge = (source, target) => {
    if (!activeEdge) return false;
    return (
      (activeEdge.source === source && activeEdge.target === target) ||
      (activeEdge.source === target && activeEdge.target === source)
    );
  };

  const isVisibleEdge = (source, target) => {
    if (visibleEdges.length > 0) {
      for (let edge of visibleEdges) {
        if (
          (edge.source === source && edge.target === target) ||
          (edge.source === target && edge.target === source)
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const visibleNodes = new Set();
  if (hideUnused) {
    if (markers.visibleNodes) {
      markers.visibleNodes.forEach((n) => visibleNodes.add(n));
    } else {
      edges.forEach((edge) => {
        if (
          isPathEdge(edge.source, edge.target) ||
          isCheckingEdge(edge.source, edge.target) ||
          isVisibleEdge(edge.source, edge.target)
        ) {
          visibleNodes.add(edge.source);
          visibleNodes.add(edge.target);
        }
      });
    }
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-[600px] relative overflow-hidden rounded-xl border shadow-inner cursor-grab active:cursor-grabbing"
      style={{ background: "var(--sim-grid)", borderColor: "var(--sim-rule)" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <svg width="100%" height="100%">
        {/* Dotted Background Pattern */}
        <defs>
          <pattern
            id="dotted-pattern"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x % 20}, ${pan.y % 20}) scale(${scale})`}
          >
            <circle cx="10" cy="10" r="1" style={{ fill: "var(--sim-rule)" }} />
          </pattern>
          <marker
            id="edge-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M 0 0 L 10 5 L 0 10 z"
              style={{ fill: "var(--sim-ink-muted)" }}
            />
          </marker>
        </defs>
        <rect width="100%" height="100%" fill="url(#dotted-pattern)" />

        {/* Graph Content */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
          {/* Edges */}
          {edges.map((edge, idx) => {
            const srcNode = nodes.find((n) => n.id === edge.source);
            const tgtNode = nodes.find((n) => n.id === edge.target);
            if (!srcNode || !tgtNode) return null;

            const inPath = isPathEdge(edge.source, edge.target);
            const isChecking = isCheckingEdge(edge.source, edge.target);
            const isVisible = isVisibleEdge(edge.source, edge.target);

            if (hideUnused && !inPath && !isChecking && !isVisible) return null;

            const strokeColor = inPath
              ? "var(--sim-done)"
              : isChecking
                ? "var(--sim-looking)"
                : "var(--sim-rule)";

            // Second cue besides color: marked edges are thick, and the edge being checked is dashed.
            const strokeWidth = inPath || isChecking ? 4 : 2;
            // Directed edges stop at the target circle (radius 22) so the arrowhead stays visible.
            const dx = tgtNode.x - srcNode.x;
            const dy = tgtNode.y - srcNode.y;
            const len = Math.hypot(dx, dy) || 1;
            const endX = directed ? tgtNode.x - (dx / len) * 24 : tgtNode.x;
            const endY = directed ? tgtNode.y - (dy / len) * 24 : tgtNode.y;

            return (
              <g key={`edge-${idx}`}>
                <line
                  x1={srcNode.x}
                  y1={srcNode.y}
                  x2={endX}
                  y2={endY}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={isChecking && !inPath ? "6 4" : undefined}
                  markerEnd={directed ? "url(#edge-arrow)" : undefined}
                  className="transition-colors duration-300"
                />
                <rect
                  x={(srcNode.x + tgtNode.x) / 2 - 12}
                  y={(srcNode.y + tgtNode.y) / 2 - 10}
                  width="24"
                  height="20"
                  rx="4"
                  strokeWidth={inPath || isChecking ? 2 : 1}
                  style={{
                    fill: "var(--sim-paper)",
                    stroke: inPath
                      ? "var(--sim-done)"
                      : isChecking
                        ? "var(--sim-looking)"
                        : "var(--sim-rule)",
                  }}
                />
                <text
                  x={(srcNode.x + tgtNode.x) / 2}
                  y={(srcNode.y + tgtNode.y) / 2 + 4}
                  textAnchor="middle"
                  className="text-[10px] font-bold"
                  style={{ fill: "var(--sim-ink)" }}
                >
                  {edge.weight}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            if (hideUnused && !visibleNodes.has(node.id)) return null;

            // Color (looking/changing/done) plus a second cue: ring, badge or dashed stroke.
            const isActive = activeNode === node.id;
            const isUpdated = updatedNode === node.id;
            const isOpen = openSet.has(node.id);
            const isDone =
              path.includes(node.id) ||
              (!isUpdated && !isActive && visited.has(node.id));
            const color = isDone
              ? "done"
              : isUpdated
                ? "changing"
                : isActive || checkingNode === node.id
                  ? "looking"
                  : isOpen
                    ? "changing"
                    : null;
            const badge = color === "done" ? "✓" : isUpdated ? "⇄" : null;

            return (
              <motion.g
                key={node.id}
                initial={false}
                animate={{ x: node.x, y: node.y }}
                transition={
                  draggingNodeId === node.id
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 300, damping: 25 }
                }
                role="button"
                tabIndex={0}
                aria-label={`Node ${node.id}; use arrow keys to move`}
                onKeyDown={(event) => {
                  const delta = {
                    ArrowLeft: [-10, 0],
                    ArrowRight: [10, 0],
                    ArrowUp: [0, -10],
                    ArrowDown: [0, 10],
                  }[event.key];
                  if (delta) {
                    event.preventDefault();
                    onNodePositionChange?.(node.id, ...delta);
                  }
                }}
                onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                className={
                  draggingNodeId === node.id ? "cursor-grabbing" : "cursor-grab"
                }
              >
                {isActive && (
                  <circle
                    r={27}
                    fill="none"
                    strokeWidth={2}
                    style={{ stroke: "var(--sim-ink)" }}
                  />
                )}
                <circle
                  cx={0}
                  cy={0}
                  r={22}
                  strokeWidth={color ? 3 : 2}
                  strokeDasharray={isOpen && !isUpdated ? "4 3" : undefined}
                  className="transition-colors duration-300"
                  style={{
                    fill: color
                      ? `var(--sim-${color}-tint)`
                      : "var(--sim-paper)",
                    stroke: color
                      ? `var(--sim-${color})`
                      : "var(--sim-ink-muted)",
                  }}
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  className="font-black text-sm pointer-events-none"
                  style={{ fill: "var(--sim-ink)" }}
                >
                  {node.id}
                </text>
                {badge && (
                  <text
                    x={17}
                    y={-14}
                    textAnchor="middle"
                    className="text-[11px] font-black pointer-events-none"
                    style={{ fill: "var(--sim-ink)" }}
                  >
                    {badge}
                  </text>
                )}

                {/* Distance Label below node */}
                {nodeLabels && (
                  <text
                    x={0}
                    y={38}
                    textAnchor="middle"
                    className="text-[11px] font-bold"
                    style={{ fill: "var(--sim-ink-muted)" }}
                  >
                    {nodeLabels[node.id]}
                  </text>
                )}
                {!nodeLabels && markers.distances && (
                  <text
                    x={0}
                    y={36}
                    textAnchor="middle"
                    className="text-[11px] font-bold"
                    style={{ fill: "var(--sim-ink-muted)" }}
                  >
                    {markers.distances[node.id] === Infinity
                      ? "∞"
                      : markers.distances[node.id]}
                  </text>
                )}
              </motion.g>
            );
          })}
        </g>
      </svg>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 right-4 flex gap-2">
        <button
          aria-label="Zoom in"
          onClick={(e) => {
            e.stopPropagation();
            setScale((s) => Math.min(3, s + 0.2));
          }}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          +
        </button>
        <button
          aria-label="Zoom out"
          onClick={(e) => {
            e.stopPropagation();
            setScale((s) => Math.max(0.2, s - 0.2));
          }}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          -
        </button>
        <button
          aria-label="Fit graph to view"
          onClick={(e) => {
            e.stopPropagation();
            fitToView();
          }}
          className="px-3 h-8 flex items-center justify-center rounded-lg bg-white/90 dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-xs font-bold"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
