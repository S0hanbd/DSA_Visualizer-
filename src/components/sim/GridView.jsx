import { useLayoutEffect, useRef, useState } from "react";
import {
  cellMarks,
  changingIcon,
  cornerGlyph,
  markClass,
  markStyle,
} from "./marks.js";

const cellBase =
  "relative flex h-9 min-w-9 items-center justify-center rounded px-2 text-sm tabular-nums";

/** 2D grid with marks and optional dependency arrows (arrows: [{from:"r,c", to:"r,c"}]). */
export default function GridView({
  rows,
  rowHeaders,
  colHeaders,
  corner,
  marks,
  caption,
  cellLabel,
  arrows = [],
  icon,
}) {
  const box = useRef(null);
  const [lines, setLines] = useState([]);
  const cols = rows[0]?.length ?? 0;
  const arrowKey = arrows.map((a) => `${a.from}>${a.to}`).join("|");

  // Re-measure the cells whenever marks or arrows change.
  useLayoutEffect(() => {
    const root = box.current;
    if (!root || !arrowKey) return setLines([]);
    const o = root.getBoundingClientRect();
    const cellBox = (k) => {
      const el = root.querySelector(`[data-key="${k}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - o.left + r.width / 2,
        y: r.top - o.top + r.height / 2,
        hw: r.width / 2,
        hh: r.height / 2,
      };
    };
    // Clip the centre-to-centre line at both cell borders so it never crosses the values.
    const edge = (b, dx, dy) => {
      const t = Math.min(
        dx ? b.hw / Math.abs(dx) : Infinity,
        dy ? b.hh / Math.abs(dy) : Infinity,
      );
      return [b.x + dx * t, b.y + dy * t];
    };
    setLines(
      arrowKey
        .split("|")
        .map((s) => s.split(">").map(cellBox))
        .filter(([p, q]) => p && q && (p.x !== q.x || p.y !== q.y))
        .map(([p, q]) => {
          const dx = q.x - p.x,
            dy = q.y - p.y;
          return [edge(p, dx, dy), edge(q, -dx, -dy)];
        }),
    );
  }, [arrowKey, marks, rows]);

  return (
    <figure
      className="overflow-x-auto rounded-xl p-4"
      style={{
        background: "var(--sim-grid)",
        fontFamily: "var(--sim-font-ui)",
      }}
    >
      <div
        role="grid"
        aria-label={caption}
        ref={box}
        className="relative grid min-w-max gap-1"
        style={{
          gridTemplateColumns: `${rowHeaders ? "max-content " : ""}repeat(${cols}, minmax(2.25rem, 1fr))`,
          color: "var(--sim-ink)",
        }}
      >
        {colHeaders && (
          <div role="row" className="contents">
            {rowHeaders && (
              <span role="columnheader" className="p-1 text-xs">
                {corner}
              </span>
            )}
            {colHeaders.map((h, j) => (
              <span
                key={j}
                role="columnheader"
                className="p-1 text-center text-xs font-bold"
              >
                {h}
              </span>
            ))}
          </div>
        )}
        {rows.map((row, i) => (
          <div role="row" className="contents" key={i}>
            {rowHeaders && (
              <span role="rowheader" className="p-1 text-xs font-bold">
                {rowHeaders[i]}
              </span>
            )}
            {row.map((value, j) => {
              const key = `${i},${j}`,
                m = cellMarks(marks, key),
                glyph = cornerGlyph(m),
                ic = changingIcon(m, icon);
              return (
                <span
                  key={key}
                  role="gridcell"
                  data-key={key}
                  aria-label={
                    cellLabel?.(i, j, value) ??
                    `Row ${i}, column ${j}: ${value ?? "not computed"}`
                  }
                  className={`${cellBase} ${markClass(m)}`}
                  style={markStyle(m)}
                >
                  {value ?? ""}
                  {ic && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0.5 top-0 text-[10px]"
                    >
                      {ic}
                    </span>
                  )}
                  {glyph && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0.5 top-0 text-[10px]"
                    >
                      {glyph}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        ))}
        {lines.length > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <marker
                id="sim-arrow"
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path d="M0,0 L6,3 L0,6 z" fill="var(--sim-ink-muted)" />
              </marker>
            </defs>
            {lines.map(([p, q], i) => (
              <line
                key={i}
                x1={p[0]}
                y1={p[1]}
                x2={q[0]}
                y2={q[1]}
                stroke="var(--sim-ink-muted)"
                strokeWidth="1.5"
                markerEnd="url(#sim-arrow)"
              />
            ))}
          </svg>
        )}
      </div>
    </figure>
  );
}
