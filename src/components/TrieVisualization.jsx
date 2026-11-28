import { useMemo } from "react";
import { layoutTrie } from "../logic/trieInteractive.js";

const R = 19;

export default function TrieVisualization({ trie, markers = {} }) {
  const { nodes, edges } = useMemo(() => layoutTrie(trie), [trie]);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const path = new Set(markers.path ?? []);
  const maxX = Math.max(...nodes.map((n) => n.x));
  const maxY = Math.max(...nodes.map((n) => n.y));
  const width = Math.max(420, maxX + 2 * R + 80);
  const height = maxY + 2 * R + 60;
  const offset = { x: 40, y: 34 };
  return (
    <div
      className="w-full overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      style={{ minHeight: 320, maxHeight: 600 }}
      role="img"
      aria-label={`Trie with ${nodes.length - 1} letter nodes. Double-ringed nodes end a word.`}
    >
      <svg width={width} height={height} className="block mx-auto">
        {edges.map((edge) => {
          const a = byId[edge.from],
            b = byId[edge.to];
          const onPath = path.has(edge.from) && path.has(edge.to);
          const mx = (a.x + b.x) / 2 + offset.x,
            my = (a.y + b.y) / 2 + offset.y;
          return (
            <g key={`${edge.from}-${edge.to}`} data-edge={edge.char}>
              <line
                x1={a.x + offset.x}
                y1={a.y + offset.y}
                x2={b.x + offset.x}
                y2={b.y + offset.y}
                strokeWidth={onPath ? 3.5 : 2}
                className={
                  onPath
                    ? "stroke-blue-600 dark:stroke-cyan-300"
                    : "stroke-slate-400 dark:stroke-slate-500"
                }
              />
              <rect
                x={mx - 9}
                y={my - 10}
                width="18"
                height="20"
                rx="6"
                className={
                  onPath
                    ? "fill-blue-600 dark:fill-cyan-300"
                    : "fill-slate-200 dark:fill-slate-700"
                }
              />
              <text
                x={mx}
                y={my + 5}
                textAnchor="middle"
                className={`text-[13px] font-bold ${
                  onPath
                    ? "fill-white dark:fill-slate-950"
                    : "fill-slate-800 dark:fill-slate-100"
                }`}
              >
                {edge.char}
              </text>
            </g>
          );
        })}
        {nodes.map((node) => {
          const x = node.x + offset.x,
            y = node.y + offset.y;
          const created = markers.created === node.id,
            pruning = markers.pruning === node.id,
            active = markers.active === node.id,
            onPath = path.has(node.id);
          const fill = pruning
            ? "fill-amber-500"
            : created
              ? "fill-emerald-600"
              : active || onPath
                ? "fill-blue-600 dark:fill-blue-500"
                : "fill-slate-700 dark:fill-slate-600";
          const label = node.depth === 0 ? "root" : node.char;
          return (
            <g
              key={node.id}
              data-node-id={node.id}
              data-end={node.end ? "true" : "false"}
            >
              {node.end && (
                <circle
                  cx={x}
                  cy={y}
                  r={R + 6}
                  fill="none"
                  strokeWidth="3"
                  className="stroke-emerald-600 dark:stroke-emerald-300"
                />
              )}
              <circle cx={x} cy={y} r={R} className={fill} />
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                className={`${node.depth === 0 ? "text-[11px]" : "text-[16px]"} font-bold fill-white`}
              >
                {label}
              </text>
              <title>
                {node.depth === 0
                  ? "Root"
                  : `Node '${node.char}'${node.end ? ", end of word" : ""}`}
              </title>
            </g>
          );
        })}
      </svg>
      <p className="px-4 pb-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
        Letters on edges. A green double ring marks the end of a stored word.
        The blue path is the active walk.
      </p>
    </div>
  );
}
