import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { layoutForest, symbolName } from "../logic/huffmanSimulation.js";

/**
 * Draws the forest. Nodes and branches keep their keys between steps, so
 * framer-motion glides them to their new places instead of redrawing.
 */
export default function HuffmanTree({
  nodes,
  step,
  width,
  height,
  duration,
  label,
}) {
  const places = layoutForest(nodes, step.forest, width);
  const ids = Object.keys(places);
  const move = { duration, ease: "easeInOut" };
  const onPath = new Set(step.path);

  // On narrow screens the tree scrolls: keep the node being explained in view.
  const scroller = useRef(null);
  const focus = places[step.path.at(-1) ?? step.fresh ?? step.picked[0]]?.x;
  useEffect(() => {
    const box = scroller.current;
    if (focus === undefined || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({
      left: (focus / width) * box.scrollWidth - box.clientWidth / 2,
      behavior: duration ? "smooth" : "auto",
    });
  }, [focus, width, duration]);

  return (
    <div
      className="huff-scroll"
      ref={scroller}
      tabIndex={0}
      role="group"
      aria-label="Tree drawing, scrolls sideways"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ maxWidth: width, minWidth: width * 0.6 }}
        className="huff-svg"
        role="img"
        aria-label={label}
      >
        {ids.flatMap((id) =>
          nodes[id].left
            ? [nodes[id].left, nodes[id].right].map((child, side) => {
                const from = places[id];
                const to = places[child];
                const active = onPath.has(id) && onPath.has(child);
                const line = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
                return (
                  <g key={`${id}>${child}`}>
                    <motion.line
                      className="huff-edge"
                      data-active={active || undefined}
                      initial={{ ...line, opacity: 0 }}
                      animate={{ ...line, opacity: 1 }}
                      // A new branch appears once its nodes have arrived.
                      transition={{
                        ...move,
                        opacity: {
                          duration: duration / 2,
                          delay: duration / 2,
                        },
                      }}
                    />
                    {step.labelled && (
                      <motion.g
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={move}
                      >
                        <g
                          className="huff-bit"
                          data-active={active || undefined}
                          transform={`translate(${(from.x + to.x) / 2} ${(from.y + to.y) / 2})`}
                        >
                          <circle r="9" />
                          <text>{side}</text>
                        </g>
                      </motion.g>
                    )}
                  </g>
                );
              })
            : [],
        )}
        {ids.map((id) => {
          const node = nodes[id];
          const { x, y } = places[id];
          const state = step.picked.includes(id)
            ? "picked"
            : step.fresh === id
              ? "fresh"
              : onPath.has(id)
                ? "path"
                : undefined;
          const weight = step.counts?.[id] ?? node.weight;
          return (
            <motion.g
              key={id}
              className="huff-node"
              data-state={state}
              initial={{ x, y, opacity: 0 }}
              animate={{ x, y, opacity: 1 }}
              transition={move}
            >
              {node.left ? (
                <>
                  <circle r="19" />
                  <text className="huff-weight">{weight}</text>
                </>
              ) : (
                <>
                  <rect x="-21" y="-21" width="42" height="42" rx="7" />
                  <text
                    y="-7"
                    className={
                      node.symbol === " " ? "huff-space" : "huff-symbol"
                    }
                  >
                    {symbolName(node.symbol)}
                  </text>
                  <text y={node.symbol ? 10 : 0} className="huff-weight">
                    {weight}
                  </text>
                </>
              )}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
