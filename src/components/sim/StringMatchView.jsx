import { useLayoutEffect, useRef, useState } from "react";
import Legend from "./Legend.jsx";
import {
  cellsPerLine,
  patternCellState,
  splitLines,
  textCellState,
} from "./stringMatchLayout.js";

const GAP = 6;
const DESCRIPTION = {
  "string-matching":
    "ASCII byte indices; overlapping matches are included. The pattern slides one position after every window.",
  "rabin-karp":
    "ASCII byte indices; overlapping matches are included. The rolling hash lets the pattern slide forward without re-reading the text.",
  kmp: "ASCII byte indices; overlapping matches are included. The LPS table lets the pattern slide forward without re-reading the text.",
};
const LEGEND = [
  { mark: "plain", label: "Not compared", glyph: "" },
  { mark: "done", label: "Matched so far", glyph: "" },
  { mark: "looking", label: "Current comparison" },
  { mark: "changing", label: "Mismatch", glyph: "✕" },
  { mark: "done", label: "Full match", glyph: "✓" },
];
const show = (c) => (c === " " ? "␣" : c);
const WORDS = {
  looking: "comparing",
  changing: "mismatch",
  done: "matched",
  plain: "",
};

/** One bordered cell. Text cells get the tint fill; pattern cells only change border. */
function Cell({ char, label, tone, glyph, size, filled }) {
  const colored = tone !== "plain";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className="relative inline-flex shrink-0 items-center justify-center rounded-[4px] text-[15px] font-bold transition-colors motion-reduce:transition-none"
      style={{
        width: size,
        height: size,
        boxSizing: "border-box",
        border: colored
          ? `2px solid var(--sim-${tone})`
          : "1px solid var(--sim-rule)",
        backgroundColor: "var(--sim-paper)",
        backgroundImage:
          filled && colored
            ? `linear-gradient(var(--sim-${tone}-tint), var(--sim-${tone}-tint))`
            : "none",
        color: "var(--sim-ink)",
      }}
    >
      {show(char)}
      {glyph && (
        <span
          aria-hidden="true"
          className="absolute text-[10px] leading-none"
          style={{ top: 1, right: 2 }}
        >
          {glyph}
        </span>
      )}
    </span>
  );
}

const Label = ({ children }) => (
  <span
    className="w-14 shrink-0 text-sm font-bold"
    style={{ color: "var(--sim-ink)" }}
  >
    {children}
  </span>
);

function Panel({ state }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const n = state.text.length,
    m = state.pattern.length,
    size = width !== null && width < 300 ? 28 : 36,
    step = size + GAP,
    perLine = width === null ? Math.max(1, n) : cellsPerLine(width, size, GAP),
    lines = splitLines(n, m, state.start, perLine);
  const glyphFor = (tone) =>
    tone === "changing" ? "✕" : tone === "done" && state.confirmed ? "✓" : null;
  const named = (what, i, c, tone, confirmed) =>
    `${what} ${i}, ${c}${tone === "plain" ? "" : `, ${confirmed && tone === "done" ? "full match" : WORDS[tone]}`}`;
  return (
    <div
      className="space-y-4 rounded-xl p-4"
      style={{ background: "var(--sim-grid)" }}
      role="group"
      aria-label="Text and pattern alignment"
    >
      {lines.map((line, k) => (
        <div key={k}>
          <div className="flex items-center gap-4">
            <Label>Text</Label>
            <div
              ref={k === 0 ? ref : undefined}
              className="flex min-w-0 flex-1"
              style={{ gap: GAP, minHeight: size }}
            >
              {[...state.text.slice(line.from, line.to)].map((c, o) => {
                const i = line.from + o,
                  tone = textCellState(state, i),
                  label = named("Index", i, c, tone, state.confirmed);
                return (
                  <Cell
                    key={i}
                    char={c}
                    label={label}
                    tone={tone}
                    glyph={glyphFor(tone)}
                    size={size}
                    filled
                  />
                );
              })}
            </div>
          </div>
          {line.pattern.length > 0 && (
            <div className="mt-2 flex items-center gap-4">
              <Label>Pattern</Label>
              <div className="min-w-0 flex-1 overflow-hidden">
                <div
                  className="flex transition-transform duration-[250ms] ease-in-out motion-reduce:transition-none"
                  style={{
                    gap: GAP,
                    transform: `translateX(${line.pattern[0].col * step}px)`,
                  }}
                >
                  {line.pattern.map(({ j }) => {
                    const tone = patternCellState(state, j),
                      c = state.pattern[j];
                    return (
                      <Cell
                        key={j}
                        char={c}
                        label={named(
                          "Pattern index",
                          j,
                          c,
                          tone,
                          state.confirmed,
                        )}
                        tone={tone}
                        glyph={glyphFor(tone)}
                        size={size}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const codeStyle = { fontFamily: "var(--sim-font-code)", fontSize: 14 };

function HashRows({ state }) {
  const s = state.slide;
  return (
    <div className="space-y-2 text-sm" style={{ color: "var(--sim-ink)" }}>
      <p className="m-0 flex flex-wrap gap-x-3">
        <b>Hash</b>
        <span style={codeStyle}>
          Pattern hash {state.patternHash ?? "–"} · Window hash{" "}
          {state.windowHash ?? "–"}
        </span>
      </p>
      <div>
        <b>Rolling update</b>
        <p className="m-0 mt-1" style={codeStyle}>
          h = (h − t[i]×d^(m−1)) × d + t[i+m] mod q
        </p>
        <p className="m-0 mt-1" style={codeStyle}>
          {s
            ? `h = (${s.before} − ${s.out}×${state.power}) × ${state.d} + ${s.inc} mod ${state.q} = ${s.after}   (t[${s.from}] = ${s.outChar}, t[${s.from + state.length}] = ${s.incChar})`
            : `d = ${state.d}, q = ${state.q}, d^(m−1) mod q = ${state.power}. No slide yet.`}
        </p>
      </div>
    </div>
  );
}

function LpsRow({ state }) {
  const active =
    state.phase === "lps" ? (state.active?.[1] ?? null) : state.lpsUsed;
  return (
    <div role="group" aria-label="LPS table">
      <b className="text-sm">LPS table</b>
      <div className="mt-2 flex flex-wrap" style={{ gap: GAP }}>
        {[...state.pattern].map((c, j) => (
          <div key={j} className="flex flex-col items-center gap-1">
            <span className="text-xs" style={{ color: "var(--sim-ink-muted)" }}>
              {j}
            </span>
            <Cell
              char={c}
              label={`Pattern index ${j}, ${c}`}
              tone="plain"
              size={36}
            />
            <Cell
              char={String(state.lps[j] ?? "·")}
              label={`lps[${j}] = ${state.lps[j] ?? "not computed yet"}`}
              tone={j === active ? "looking" : "plain"}
              size={36}
              filled
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StringMatchView({ state, slug, metrics = {} }) {
  const rolling = state.windowHash !== undefined;
  return (
    <section
      className="w-full space-y-4 rounded-2xl p-6"
      style={{
        background: "var(--sim-paper)",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        color: "var(--sim-ink)",
        fontFamily: "var(--sim-font-ui)",
      }}
    >
      <header>
        <h2 className="m-0 text-xl font-bold">Simulation state</h2>
        <p
          className="m-0 mt-1 text-sm"
          style={{ color: "var(--sim-ink-muted)", lineHeight: 1.5 }}
        >
          {DESCRIPTION[slug]}
        </p>
      </header>
      <Panel state={state} />
      <Legend entries={LEGEND} />
      {rolling && <HashRows state={state} />}
      {slug === "kmp" && <LpsRow state={state} />}
      <p className="m-0 text-sm" style={{ color: "var(--sim-ink)" }}>
        <b>Matches found:</b> [{state.matches.join(", ")}]
        {metrics.hashComparisons !== undefined &&
          ` · Hash comparisons: ${metrics.hashComparisons}`}
        {metrics.comparisons !== undefined &&
          ` · Character comparisons: ${metrics.comparisons}`}
      </p>
    </section>
  );
}
