import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

export default function GraphColoringVisualization({
  nodes,
  edges,
  step,
  onCanvasClick,
  onNodePositionChange,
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

  const COLOR_PALETTE = [
    "#94a3b8", // 0 = uncolored (slate)
    "#ef4444", // 1 = red
    "#22c55e", // 2 = green
    "#3b82f6", // 3 = blue
    "#eab308", // 4 = yellow
  ];

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={containerRef}
        className="neo-panel relative h-[500px] w-full overflow-hidden"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          background: "var(--sim-grid)",
          cursor: isDragging
            ? "grabbing"
            : draggingNodeId
              ? "grabbing"
              : "grab",
        }}
      >
        <svg
          className="absolute inset-0 h-full w-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "0 0",
          }}
        >
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon
                points="0 0, 10 3.5, 0 7"
                style={{ fill: "var(--sim-ink-muted)" }}
              />
            </marker>
          </defs>

          {/* Edges */}
          {edges.map((edge, idx) => {
            const sourceNode = nodes.find((n) => n.id === edge.source);
            const targetNode = nodes.find((n) => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            // Highlight attacking edges
            let isAttacking = false;
            if (step?.markers?.attacking) {
              const [attackingIdx] = step.markers.attacking;
              const checkingIdx = step.markers.checking
                ? step.markers.checking[0]
                : -1;
              const aId = nodes[attackingIdx]?.id;
              const cId = nodes[checkingIdx]?.id;
              if (
                (edge.source === aId && edge.target === cId) ||
                (edge.source === cId && edge.target === aId)
              ) {
                isAttacking = true;
              }
            }

            return (
              <g key={idx}>
                <line
                  x1={sourceNode.x}
                  y1={sourceNode.y}
                  x2={targetNode.x}
                  y2={targetNode.y}
                  strokeWidth={isAttacking ? 4 : 2}
                  strokeDasharray={isAttacking ? "6 4" : undefined}
                  className="transition-colors duration-300"
                  style={{
                    stroke: isAttacking ? "var(--sim-ink)" : "var(--sim-rule)",
                  }}
                />
              </g>
            );
          })}
        </svg>

        {/* Nodes (HTML for framer-motion layout) */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "0 0",
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
          }}
        >
          {nodes.map((node, i) => {
            const colorCode = step?.color ? step.color[i] : 0;
            const nodeColor = COLOR_PALETTE[colorCode];

            let isChecking =
              step?.markers?.checking && step.markers.checking[0] === i;
            let isAttacking =
              step?.markers?.attacking && step.markers.attacking[0] === i;
            let isColored =
              step?.markers?.colored && step.markers.colored[0] === i;
            let isBacktracking =
              step?.markers?.backtracking && step.markers.backtracking[0] === i;

            // Second cue besides the border color: a badge. Conflict is ✕, colored ✓, backtrack ⇄.
            const badge = isAttacking
              ? "✕"
              : isColored
                ? "✓"
                : isBacktracking
                  ? "⇄"
                  : null;

            return (
              <motion.div
                key={node.id}
                initial={false}
                animate={{
                  x: node.x - 24,
                  y: node.y - 24,
                  scale:
                    isChecking || isAttacking || isColored || isBacktracking
                      ? 1.2
                      : 1,
                  backgroundColor: nodeColor,
                }}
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
                className="absolute flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-slate-950 shadow-lg transition-colors cursor-grab active:cursor-grabbing"
                style={{
                  zIndex: isChecking ? 10 : 1,
                  pointerEvents: "auto",
                  borderStyle: "solid",
                  borderColor: isChecking
                    ? "var(--sim-looking)"
                    : isAttacking
                      ? "var(--sim-ink)"
                      : isColored
                        ? "var(--sim-done)"
                        : isBacktracking
                          ? "var(--sim-changing)"
                          : "var(--sim-paper)",
                  borderWidth:
                    isChecking || isAttacking || isColored || isBacktracking
                      ? 4
                      : 2,
                }}
              >
                {node.id}
                {badge && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 text-[11px] font-black"
                    style={{
                      background: "var(--sim-paper)",
                      color: "var(--sim-ink)",
                      borderColor: "var(--sim-ink)",
                    }}
                  >
                    {badge}
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-4 right-4 flex gap-2">
          <button
            aria-label="Zoom in"
            onClick={() => setScale((s) => Math.min(s + 0.2, 3))}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white font-bold text-slate-700 shadow-sm border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            +
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => setScale((s) => Math.max(s - 0.2, 0.2))}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white font-bold text-slate-700 shadow-sm border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            -
          </button>
          <button
            onClick={() => {
              setScale(1);
              setPan({ x: 0, y: 0 });
            }}
            className="flex h-8 px-3 items-center justify-center rounded-lg bg-white text-xs font-bold text-slate-700 shadow-sm border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
