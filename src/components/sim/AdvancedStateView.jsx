import GridView from "./GridView.jsx";
import ItemsView from "./ItemsView.jsx";
import Legend from "./Legend.jsx";

const display = (value) =>
  value === Infinity
    ? "∞"
    : value === -Infinity
      ? "−∞"
      : typeof value === "number"
        ? Number(value.toFixed(4))
        : value;
const cellBase =
  "flex h-9 min-w-9 items-center justify-center rounded border px-2 font-mono text-sm";
/** DP state -> GridView: active cell is looking, dependencies are deps, traced path is done. */
function DpTable({ state }) {
  const keys = (list) => (list ?? []).map(([r, c]) => `${r},${c}`);
  const marks = {
    looking: keys(state.active ? [state.active] : []),
    deps: keys(state.deps),
    done: keys(state.path),
  };
  return (
    <div className="space-y-3">
      <GridView
        rows={state.table}
        rowHeaders={state.rowLabels}
        colHeaders={state.colLabels}
        corner={state.corner}
        marks={marks}
        arrows={
          marks.looking.length
            ? marks.deps.map((from) => ({ from, to: marks.looking[0] }))
            : []
        }
        caption="Dynamic programming table"
      />
      <Legend
        entries={[
          { mark: "looking", label: "cell being computed" },
          { mark: "deps", label: "cells it depends on" },
          { mark: "done", label: "traced solution" },
        ]}
      />
    </div>
  );
}
function DpSummary({ state, slug }) {
  if (slug === "zero-one-knapsack" && state.best !== undefined)
    return (
      <p className="font-bold">
        Best value: {state.best} · Chosen items:{" "}
        {state.selected.length ? state.selected.join(", ") : "none"}
      </p>
    );
  if (slug === "lcs" && state.length !== undefined)
    return (
      <p className="font-bold">
        LCS length: {state.length} · Subsequence:{" "}
        <code>{JSON.stringify(state.subsequence)}</code>
      </p>
    );
  if (slug === "edit-distance" && state.distance !== undefined)
    return <p className="font-bold">Edit distance: {state.distance}</p>;
  return null;
}
function LisView({ state }) {
  const onPath = new Set(state.path);
  return (
    <div
      className="overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-4"
      aria-label="Longest increasing subsequence dp array"
    >
      <div className="flex min-w-max gap-1">
        {state.values.map((value, i) => {
          const tone =
            i === state.active
              ? "border-blue-500 bg-blue-100 dark:bg-blue-900"
              : i === state.compared
                ? "border-amber-500 bg-amber-100 dark:bg-amber-900/40"
                : onPath.has(i)
                  ? "border-emerald-500 bg-emerald-100 dark:bg-emerald-900/30"
                  : "border-slate-300 dark:border-slate-700";
          return (
            <span
              key={i}
              className={`flex flex-col items-center rounded border px-3 py-1 ${tone}`}
            >
              <span className="text-xs">{i}</span>
              <span className="font-mono font-bold">{value}</span>
              <span className="text-xs">dp = {state.dp[i]}</span>
            </span>
          );
        })}
      </div>
      <p className="mt-3 text-xs">
        Blue: element being extended · Amber: earlier element compared · Green:
        traced subsequence.
      </p>
      {state.sequence && (
        <p className="mt-2 font-bold">
          Length: {state.length} · Sequence: [{state.sequence.join(", ")}]
        </p>
      )}
    </div>
  );
}
function KmpView({ state }) {
  const lpsPhase = state.phase === "lps",
    textIndex = !lpsPhase && state.active ? state.active[0] : null,
    patternIndex = state.active ? state.active[1] : null;
  const cell = (tone) => `${cellBase} w-9 ${tone}`;
  return (
    <div className="space-y-4">
      <p className="text-sm">
        ASCII byte indices; overlapping matches are included. The LPS table lets
        the pattern slide forward without re-reading the text.
      </p>
      <div
        className="overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-4"
        aria-label="Text and pattern alignment"
      >
        <div className="min-w-max space-y-1">
          <div className="flex gap-1">
            {[...state.text].map((c, i) => (
              <span
                key={i}
                className={cell(
                  i === textIndex
                    ? "border-blue-500 bg-blue-100 dark:bg-blue-900"
                    : !lpsPhase &&
                        i >= state.start &&
                        i < state.start + state.length
                      ? "border-amber-500 bg-amber-100 dark:bg-amber-900/40"
                      : "border-slate-300 dark:border-slate-700",
                )}
              >
                {c === " " ? "␣" : c}
              </span>
            ))}
          </div>
          <div className="flex gap-1">
            {!lpsPhase &&
              Array.from({ length: Math.max(0, state.start) }, (_, i) => (
                <span key={`s${i}`} className="w-9" aria-hidden="true" />
              ))}
            {[...state.pattern].map((c, j) => (
              <span
                key={j}
                className={cell(
                  j === patternIndex
                    ? "border-blue-500 bg-blue-100 dark:bg-blue-900"
                    : "border-slate-300 dark:border-slate-700",
                )}
              >
                {c === " " ? "␣" : c}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto" aria-label="LPS failure table">
        <table className="text-left text-sm">
          <tbody>
            <tr>
              <th className="p-2 pr-4" scope="row">
                Pattern
              </th>
              {[...state.pattern].map((c, j) => (
                <td key={j} className="p-2 font-mono">
                  {c === " " ? "␣" : c}
                </td>
              ))}
            </tr>
            <tr>
              <th className="p-2 pr-4" scope="row">
                Index
              </th>
              {[...state.pattern].map((_, j) => (
                <td key={j} className="p-2">
                  {j}
                </td>
              ))}
            </tr>
            <tr>
              <th className="p-2 pr-4" scope="row">
                LPS
              </th>
              {state.lps.map((value, j) => (
                <td
                  key={j}
                  className={`p-2 font-bold ${j === patternIndex && lpsPhase ? "bg-blue-100 dark:bg-blue-900" : ""}`}
                >
                  {value ?? "·"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="font-bold">
        Verified matches: [{state.matches.join(", ")}]
      </p>
    </div>
  );
}
const Summary = ({ state }) =>
  state.summary ? <p className="mb-3 font-bold">{state.summary}</p> : null;
const LEGEND_GREEDY = [
  { mark: "looking", label: "Being considered" },
  { mark: "changing", label: "Taken partly or slot being filled" },
  { mark: "done", label: "Taken in full or scheduled" },
  { mark: "crossed", label: "Rejected" },
];
function KnapsackView({ state }) {
  const items = state.items.map((it) => ({
    id: it.id,
    fields: [
      { name: "weight", value: it.weight },
      { name: "value", value: it.value },
      { name: "per kg", value: display(it.value / it.weight) },
    ],
    fraction: state.selected.find((s) => s.id === it.id)?.fraction ?? 0,
  }));
  return (
    <>
      <Summary state={state} />
      <ItemsView
        items={items}
        marks={state.marks}
        capacity={{
          used: display(state.capacity - state.remaining),
          total: state.capacity,
          unit: "kg",
        }}
      />
      <Legend entries={LEGEND_GREEDY} />
    </>
  );
}
function JobsView({ state }) {
  const scheduled = new Set(state.slots.filter(Boolean).map((j) => j.id));
  const items = state.jobs.map((j) => ({
    id: j.id,
    fields: [
      { name: "deadline", value: j.deadline },
      { name: "profit", value: j.profit },
    ],
    fraction: scheduled.has(j.id) ? 1 : 0,
  }));
  const slots = state.slots.map((j, i) => ({
    index: i + 1,
    itemId: j?.id,
    key: `s${i + 1}`,
  }));
  return (
    <>
      <Summary state={state} />
      <ItemsView items={items} marks={state.marks} slots={slots} />
      <Legend entries={LEGEND_GREEDY} />
    </>
  );
}
/** Distance table with arrows from each dependency to the cell being looked at. */
function MatrixView({ state, rows, rowHeaders, corner, caption, note }) {
  const marks = state.marks ?? {},
    target = marks.looking?.[0] ?? marks.changing?.[0];
  const arrows = target
    ? (marks.deps ?? [])
        .filter((d) => d !== target)
        .map((from) => ({ from, to: target }))
    : [];
  return (
    <>
      <Summary state={state} />
      <p className="mb-2 text-sm">{note}</p>
      <GridView
        rows={rows.map((r) => r.map(display))}
        rowHeaders={rowHeaders}
        colHeaders={state.nodes}
        corner={corner}
        marks={marks}
        caption={caption}
        arrows={arrows}
      />
      <Legend
        entries={[
          { mark: "looking", label: "Cell being checked" },
          { mark: "deps", label: "Cells it is built from" },
          { mark: "changing", label: "Improved" },
          { mark: "ring", label: "Row and column in use" },
          { mark: "crossed", label: "Negative cycle" },
        ]}
      />
    </>
  );
}
export default function StateView({ state, slug }) {
  if (!state)
    return <p>Load the example or edit the input, then Run simulation.</p>;
  if (state.kind === "dp")
    return (
      <>
        <DpSummary state={state} slug={slug} />
        <DpTable state={state} />
      </>
    );
  if (slug === "lis") return <LisView state={state} />;
  if (slug === "kmp") return <KmpView state={state} />;
  if (slug === "fractional-knapsack") return <KnapsackView state={state} />;
  if (slug === "job-scheduling") return <JobsView state={state} />;
  if (slug === "bellman-ford")
    return (
      <MatrixView
        state={state}
        rows={state.table}
        rowHeaders={state.rowLabels}
        corner="Round"
        caption="Bellman-Ford distances, one row per round"
        note="Each row copies the one above, then edges lower some distances."
      />
    );
  if (slug === "floyd-warshall")
    return (
      <MatrixView
        state={state}
        rows={state.distances}
        rowHeaders={state.nodes}
        corner="From / To"
        caption="Floyd-Warshall distance matrix"
        note="Ringed cells are row k and column k, the only cells that feed this round."
      />
    );
  return (
    <div className="space-y-4">
      <p className="text-sm">
        ASCII byte indices; overlapping matches are included. An empty pattern
        matches every boundary.
      </p>
      <div
        className="overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-4"
        aria-label="Text window"
      >
        <div className="flex min-w-max gap-1">
          {[...state.text].map((c, i) => (
            <span
              key={i}
              className={`flex flex-col items-center rounded border px-2 py-1 ${i >= state.start && i < state.start + state.length ? "border-blue-500 bg-blue-100 dark:bg-blue-900" : "border-slate-300"}`}
            >
              <span className="text-xs">{i}</span>
              <span className="font-mono font-bold">{c === " " ? "␣" : c}</span>
            </span>
          ))}
        </div>
      </div>
      <p>
        Pattern:{" "}
        <code className="break-all">{JSON.stringify(state.pattern)}</code>
      </p>
      {state.windowHash !== undefined && (
        <p>
          Window hash: {state.windowHash} · Pattern hash: {state.patternHash}
        </p>
      )}
      <p className="font-bold">
        Verified matches: [{state.matches.join(", ")}]
      </p>
    </div>
  );
}
