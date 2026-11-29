import { cellMarks, cornerGlyph, markClass, markStyle } from "./marks.js";

/** Square N x N board. `cells(r, c)` returns { piece?, label? }; marks use "r,c" keys. */
export default function BoardView({ size, cells, marks, caption }) {
  const idx = Array.from({ length: size }, (_, i) => i);
  const edge = {
    color: "var(--sim-ink-muted)",
    fontFamily: "var(--sim-font-ui)",
  };
  return (
    <div
      className="inline-grid gap-0.5 text-xs font-bold"
      style={{ gridTemplateColumns: `auto repeat(${size}, auto)` }}
      role="grid"
      aria-label={caption}
    >
      <span aria-hidden="true" />
      {idx.map((c) => (
        <span key={c} aria-hidden="true" className="text-center" style={edge}>
          {c + 1}
        </span>
      ))}
      {idx.map((r) => (
        <div key={r} role="row" className="contents">
          <span
            aria-hidden="true"
            className="flex items-center justify-center px-1"
            style={edge}
          >
            {r + 1}
          </span>
          {idx.map((c) => {
            const m = cellMarks(marks, `${r},${c}`);
            const { piece, label } = cells(r, c) ?? {};
            const glyph = cornerGlyph(m);
            const name = [
              `Row ${r + 1}, column ${c + 1}`,
              piece,
              label,
              m.crossed && "attacked",
              m.looking && "being tested",
              m.changing && "changing",
              m.done && "in solution",
            ]
              .filter(Boolean)
              .join(", ");
            const colored = m.looking || m.changing || m.done;
            return (
              <div
                key={c}
                role="gridcell"
                aria-label={name}
                className={`relative flex h-10 w-10 items-center justify-center rounded-sm text-2xl sm:h-14 sm:w-14 sm:text-3xl ${markClass(m)}`}
                style={{
                  ...markStyle(m),
                  ...(colored
                    ? {}
                    : {
                        background:
                          (r + c) % 2 ? "var(--sim-grid)" : "var(--sim-paper)",
                      }),
                }}
              >
                {glyph && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0.5 top-0 text-[10px] leading-4"
                  >
                    {glyph}
                  </span>
                )}
                {piece === "queen" ? "♛" : label}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
