import { motion, AnimatePresence } from "framer-motion";
import Legend from "./sim/Legend.jsx";

const LEGEND = [
  { mark: "looking", label: "Comparing" },
  { mark: "ring", label: "Pivot, min or key" },
  { mark: "changing", label: "Swap, shift or write" },
  { mark: "done", label: "Sorted" },
];

// Three state colors from tokens.css; the pivot, minimum and key are a ring, not a color.
function barState(index, step, slug) {
  if (step.sorted?.includes(index)) return { color: "done", glyph: "✓" };
  if (step.swapping?.includes(index)) return { color: "changing", glyph: "⇄" };
  if (step.comparing?.includes(index)) {
    const marked =
      step.minIdx === index ||
      step.keyIdx === index ||
      step.markers?.pivot === index ||
      (slug === "heap-sort" && step.comparing[0] === index);
    return marked ? { ring: true } : { color: "looking" };
  }
  const ring =
    step.minIdx === index ||
    step.keyIdx === index ||
    step.markers?.pivot === index;
  return { ring };
}

function ExtraBadge({ step, slug }) {
  if (slug === "shell-sort" && step.markers?.gap != null) {
    return (
      <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
        Gap = {step.markers.gap}
      </span>
    );
  }
  if (slug === "counting-sort" && step.markers?.phase != null) {
    const labels = {
      1: "Phase 1: Count",
      2: "Phase 2: Prefix Sum",
      3: "Phase 3: Reconstruct",
    };
    return (
      <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
        {labels[step.markers.phase]}
      </span>
    );
  }
  if (slug === "radix-sort" && step.markers?.digitPass != null) {
    const digitName =
      step.markers.exp === 1
        ? "Units"
        : step.markers.exp === 10
          ? "Tens"
          : step.markers.exp === 100
            ? "Hundreds"
            : `10^${Math.log10(step.markers.exp)}`;
    return (
      <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-black text-pink-700 dark:bg-pink-900/60 dark:text-pink-300">
        Pass {step.markers.digitPass} · {digitName} digit
      </span>
    );
  }
  if (slug === "quick-sort" && step.markers?.pivot != null) {
    return (
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
        Pivot @ index {step.markers.pivot}
      </span>
    );
  }
  if (slug === "merge-sort" && step.markers?.left != null) {
    return (
      <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
        [{step.markers.left}…{step.markers.mid}] ↔ [{step.markers.mid + 1}…
        {step.markers.right}]
      </span>
    );
  }
  return null;
}

export default function VisualizationBars({ step, algorithm }) {
  const values = step.array;
  const max = Math.max(...values, 1);
  const slug = algorithm?.slug;

  return (
    <section className="neo-panel p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="muted-label">Visualization</p>
          <h2 className="mt-1 text-2xl font-black">Animated Array State</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExtraBadge step={step} slug={slug} />
          <AnimatePresence mode="wait">
            <motion.span
              key={step.status}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.18 }}
              className="rounded-full bg-slate-200 px-3 py-1 text-xs font-black text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {step.status}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      <div className="neo-inset flex h-80 items-end justify-center gap-2 overflow-hidden p-4 sm:gap-3">
        {(() => {
          const occurrences = {};
          return values.map((value, index) => {
            occurrences[value] = (occurrences[value] || 0) + 1;
            const itemKey = `${value}-${occurrences[value] - 1}`;
            const { color, ring, glyph } = barState(index, step, slug);
            return (
              <motion.div
                key={itemKey}
                layout
                transition={{ type: "spring", stiffness: 160, damping: 20 }}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <motion.div
                  initial={{ height: 20, opacity: 0.75 }}
                  animate={{
                    height: `${Math.max(14, (value / max) * 100)}%`,
                    opacity: 1,
                  }}
                  transition={{ type: "spring", stiffness: 160, damping: 20 }}
                  className="w-full max-w-12 rounded-t-2xl"
                  style={{
                    background: color
                      ? `var(--sim-${color})`
                      : "var(--sim-ink-muted)",
                    outline: ring ? "2px solid var(--sim-ink)" : undefined,
                    outlineOffset: 2,
                  }}
                />
                <span className="text-xs font-black text-slate-600 dark:text-slate-300">
                  {glyph} {value}
                </span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  [{index}]
                </span>
              </motion.div>
            );
          });
        })()}
      </div>

      {algorithm?.type === "searching" && (
        <p className="mt-4 text-sm font-bold">
          {slug === "binary-search"
            ? "Binary search uses an automatically sorted copy. "
            : "Sequential search. "}
          {["left", "mid", "right", "i"]
            .filter((key) => step.markers?.[key] !== undefined)
            .map((key) => `${key} = ${step.markers[key]}`)
            .join(" · ")}
        </p>
      )}
      {["count", "output", "leftBuffer", "rightBuffer"]
        .filter((key) => Array.isArray(step[key]) && step[key].length)
        .map((key) => (
          <div className="mt-3" key={key}>
            <p className="text-xs font-bold uppercase text-slate-500">{key}</p>
            <div
              className="mt-2 flex flex-wrap gap-1 max-h-32 overflow-y-auto"
              aria-label={`${key} array`}
            >
              {step[key]
                .map((value, index) => ({ value, index }))
                .filter(({ value }) => key !== "count" || value !== 0)
                .slice(0, 100)
                .map(({ value, index }) => (
                  <span
                    className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs font-mono"
                    key={index}
                  >
                    [{index}] {value ?? "·"}
                  </span>
                ))}
            </div>
            {key === "count" &&
              step.count.filter((value) => value !== 0).length > 100 && (
                <p className="text-xs">
                  First 100 nonzero counts shown; all counts are retained in
                  this bounded snapshot.
                </p>
              )}
          </div>
        ))}

      <Legend entries={LEGEND} />
    </section>
  );
}
