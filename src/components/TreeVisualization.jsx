import { useState } from "react";
import { motion } from "framer-motion";

export default function TreeVisualization({
  tree,
  markers,
  height = "h-[600px]",
  embedded = false,
}) {
  // Pan and Zoom State
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomSensitivity = 0.001;
    const delta = -e.deltaY * zoomSensitivity;
    setScale((prevScale) => Math.min(Math.max(0.2, prevScale + delta), 3));
  };

  const handlePointerDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };
  // We need to render the edges (lines) first so they are behind the nodes.
  const edges = [];
  const nodes = [];

  const traverse = (node) => {
    if (!node) return;
    nodes.push(node);
    if (node.left) {
      edges.push({ source: node, target: node.left });
      traverse(node.left);
    }
    if (node.right) {
      edges.push({ source: node, target: node.right });
      traverse(node.right);
    }
  };

  traverse(tree);

  // Find bounding box to center the tree
  let minX = 0,
    maxX = 0,
    maxY = 0;
  nodes.forEach((n) => {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y > maxY) maxY = n.y;
  });

  const width = Math.max(600, maxX - minX + 200);
  const heightVal = Math.max(400, maxY + 150);

  // Offset to center the root which is at x=0
  const offsetX = 100 - minX;
  const offsetY = 50;

  return (
    <div
      className={`relative w-full ${height} ${
        embedded
          ? "bg-transparent shadow-none border-0"
          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm"
      } overflow-hidden cursor-grab active:cursor-grabbing`}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Dotted background pattern */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="dotPattern"
            x="0"
            y="0"
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}
          >
            <circle
              cx="2"
              cy="2"
              r="1"
              className="fill-slate-300 dark:fill-slate-700"
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="url(#dotPattern)" />
      </svg>

      <div
        className="absolute inset-0 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
        }}
      >
        <div
          className="relative"
          style={{
            width,
            height: heightVal,
            minWidth: "100%",
            minHeight: "100%",
          }}
        >
          {/* EDGES */}
          <svg
            className="absolute inset-0 pointer-events-none"
            style={{ width: "100%", height: "100%" }}
          >
            {edges.map((edge) => {
              const sx = edge.source.x + offsetX;
              const sy = edge.source.y + offsetY;
              const tx = edge.target.x + offsetX;
              const ty = edge.target.y + offsetY;
              // Bezier curve for edges
              const path = `M ${sx} ${sy + 20} C ${sx} ${sy + 40}, ${tx} ${ty - 40}, ${tx} ${ty - 20}`;
              return (
                <motion.path
                  key={`${edge.source.id}-${edge.target.id}`}
                  d={path}
                  fill="none"
                  strokeWidth="2"
                  className="stroke-slate-400 dark:stroke-slate-600"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.4 }}
                />
              );
            })}
          </svg>

          {/* NODES */}
          {nodes.map((node) => {
            const isComparing = markers?.comparing?.includes(node.id);
            const isSwapping = markers?.swapping?.includes(node.id);
            const isInserted = markers?.inserted === node.id;
            const isActive = markers?.active === node.id;

            let bgColor = "bg-slate-700 dark:bg-slate-600"; // Default dark circle
            if (isActive || isComparing) bgColor = "bg-blue-600";
            if (isSwapping) bgColor = "bg-amber-600";
            if (isInserted) bgColor = "bg-emerald-600";
            // Red-black nodes keep their color; the step state is shown as a ring.
            const isRB = node.color === "red" || node.color === "black";
            let ring = "";
            if (isRB) {
              bgColor =
                node.color === "red"
                  ? "bg-red-600 border-2 border-red-900 dark:border-red-200"
                  : "bg-slate-950 border-2 border-slate-400 dark:border-slate-200";
              if (isActive || isComparing)
                ring = "ring-4 ring-blue-500 dark:ring-sky-300";
              if (isSwapping) ring = "ring-4 ring-amber-500 dark:ring-amber-300";
              if (isInserted)
                ring = "ring-4 ring-emerald-500 dark:ring-emerald-300";
            }

            return (
              <motion.div
                key={node.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: 1,
                  opacity: 1,
                  x: node.x + offsetX - 24,
                  y: node.y + offsetY - 24,
                }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className={`absolute w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg shadow-md z-10 ${bgColor} ${ring}`}
                style={{ originX: 0.5, originY: 0.5 }}
                data-color={isRB ? node.color : undefined}
                aria-label={isRB ? `${node.val}, ${node.color} node` : undefined}
              >
                {node.val}
                {isRB && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] font-black text-slate-900 border border-slate-500"
                  >
                    {node.color === "red" ? "R" : "B"}
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 right-4 flex gap-2 z-20">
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
          onClick={(e) => {
            e.stopPropagation();
            setScale(1);
            setPan({ x: 0, y: 0 });
          }}
          className="px-3 h-8 flex items-center justify-center rounded-lg bg-white/90 dark:bg-slate-800/90 shadow-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-xs font-bold"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
