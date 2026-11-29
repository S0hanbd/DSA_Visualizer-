import { markClass, markStyle } from "./marks.js";

const GLYPH = { changing: "⇄", done: "✓", crossed: "✕" };

/** Swatch plus label for each mark used by the view above it. */
export default function Legend({ entries }) {
  return (
    <ul
      className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
      style={{ color: "var(--sim-ink)", fontFamily: "var(--sim-font-ui)" }}
    >
      {entries.map(({ mark, label, glyph }) => {
        const m = { [mark === "deps" ? "dep" : mark]: true };
        return (
          <li key={label} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`inline-flex h-4 w-4 items-center justify-center rounded text-[10px] ${markClass(m)}`}
              style={markStyle(m)}
            >
              {glyph ?? GLYPH[mark] ?? ""}
            </span>
            {label}
          </li>
        );
      })}
    </ul>
  );
}
