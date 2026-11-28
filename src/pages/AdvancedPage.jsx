import { useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import CodeViewer from "../components/CodeViewer.jsx";
import ExecutionSteps from "../components/ExecutionSteps.jsx";
import ComplexitySummary from "../components/ComplexitySummary.jsx";
import PlaybackControls from "../components/PlaybackControls.jsx";
import usePlayback from "../hooks/usePlayback.js";
import {
  advancedBuilders,
  advancedExamples,
} from "../logic/advancedSimulations.js";
import { algorithmMap } from "../data/algorithms.js";

const display = (value) =>
  value === Infinity
    ? "∞"
    : value === -Infinity
      ? "−∞"
      : typeof value === "number"
        ? Number(value.toFixed(4))
        : value;
function Table({ headers, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {headers.map((h) => (
              <th className="p-2 border-b border-slate-300" scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td
                  className="p-2 border-b border-slate-200 dark:border-slate-700"
                  key={j}
                >
                  {display(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const cellBase =
  "flex h-9 min-w-9 items-center justify-center rounded border px-2 font-mono text-sm";
const keyOf = ([r, c]) => `${r},${c}`;
/** Reusable 2D DP grid: highlights the active cell, its dependencies and the traced path. */
function DpTable({ state }) {
  const active = state.active ? keyOf(state.active) : null,
    deps = new Set((state.deps ?? []).map(keyOf)),
    path = new Set((state.path ?? []).map(keyOf));
  return (
    <div className="space-y-3">
      <div
        className="overflow-x-auto rounded-xl bg-slate-100 dark:bg-slate-800 p-4"
        aria-label="Dynamic programming table"
      >
        <div
          className="grid min-w-max gap-1"
          style={{
            gridTemplateColumns: `max-content repeat(${state.colLabels.length}, minmax(2.25rem, 1fr))`,
          }}
        >
          <span className="p-1 text-xs">{state.corner}</span>
          {state.colLabels.map((label, j) => (
            <span key={j} className="p-1 text-center text-xs font-bold">
              {label}
            </span>
          ))}
          {state.rowLabels.map((label, i) => [
            <span key={`r${i}`} className="p-1 text-xs font-bold">
              {label}
            </span>,
            ...state.colLabels.map((_, j) => {
              const key = keyOf([i, j]),
                value = state.table[i][j];
              const tone =
                key === active
                  ? "border-blue-500 bg-blue-100 dark:bg-blue-900"
                  : deps.has(key)
                    ? "border-amber-500 bg-amber-100 dark:bg-amber-900/40"
                    : path.has(key)
                      ? "border-emerald-500 bg-emerald-100 dark:bg-emerald-900/30"
                      : "border-slate-300 dark:border-slate-700";
              return (
                <span
                  key={key}
                  className={`${cellBase} ${tone}`}
                  aria-label={`Row ${i}, column ${j}: ${value ?? "not computed"}`}
                >
                  {value ?? ""}
                </span>
              );
            }),
          ])}
        </div>
      </div>
      <p className="text-xs">
        Blue: cell being computed · Amber: cells it depends on · Green: traced
        solution.
      </p>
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
        ASCII byte indices; overlapping matches are included. The LPS table
        lets the pattern slide forward without re-reading the text.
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
function StateView({ state, slug }) {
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
  if (slug === "fractional-knapsack")
    return (
      <>
        <p className="mb-4 font-bold">
          Value: {display(state.totalValue)} · Remaining capacity:{" "}
          {display(state.remaining)}
        </p>
        <Table
          headers={["Item", "Weight", "Value", "Ratio", "Selected fraction"]}
          rows={state.items.map((item) => [
            item.id,
            item.weight,
            item.value,
            item.value / item.weight,
            state.selected.find((s) => s.id === item.id)?.fraction ?? 0,
          ])}
        />
      </>
    );
  if (slug === "job-scheduling")
    return (
      <>
        <p className="mb-4 font-bold">
          Total profit: {display(state.totalProfit)}
        </p>
        <Table
          headers={["Slot (1-based)", "Job", "Deadline", "Profit"]}
          rows={state.slots.map((job, i) => [
            i + 1,
            job?.id ?? "Free",
            job?.deadline ?? "—",
            job?.profit ?? "—",
          ])}
        />
      </>
    );
  if (slug === "bellman-ford")
    return (
      <>
        <p className="mb-4">
          Directed edges; ∞ = unreachable, −∞ = affected by a reachable negative
          cycle.
        </p>
        <Table
          headers={["Node", "Distance", "Parent"]}
          rows={state.nodes.map((id) => [
            id,
            state.distances[id],
            state.parents[id] ?? "—",
          ])}
        />
      </>
    );
  if (slug === "floyd-warshall")
    return (
      <>
        <p className="mb-4">
          All-pairs directed distances; −∞ marks paths affected by negative
          cycles.
        </p>
        <Table
          headers={["From / To", ...state.nodes]}
          rows={state.nodes.map((id, i) => [id, ...state.distances[i]])}
        />
      </>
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

export default function AdvancedPage() {
  const location = useLocation(),
    slug = location.pathname.split("/").at(-1);
  return <Workspace key={slug} slug={slug} />;
}
function Workspace({ slug }) {
  const algorithm = algorithmMap[slug],
    example = advancedExamples[slug];
  const [input, setInput] = useState(() => JSON.stringify(example, null, 2)),
    [error, setError] = useState("");
  const idle = {
    status: "Ready",
    explanation: "Edit the validated example, then Run simulation.",
    markers: {},
  };
  const playback = usePlayback(example, idle);
  const run = () => {
    try {
      const data = JSON.parse(input);
      const result = advancedBuilders[slug](data);
      playback.begin([idle, ...result.steps], data, "Simulation completed");
      setError("");
    } catch (error) {
      setError(error.message);
    }
  };
  return (
    <div className="mx-auto flex w-full gap-6 px-4 py-8">
      <Sidebar />
      <div className="min-w-0 flex-1 space-y-6">
        <header className="neo-panel p-6">
          <p className="muted-label">{algorithm.category}</p>
          <h1 className="mt-2 text-3xl font-black">{algorithm.title}</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {algorithm.description}
          </p>
        </header>
        <section className="neo-panel p-5 space-y-4">
          <label className="block font-bold">
            Simulation input (JSON)
            <textarea
              className="mt-2 w-full rounded-xl border border-slate-300 bg-slate-50 dark:bg-slate-800 p-4 font-mono text-sm"
              rows={9}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!playback.canMutate}
            />
          </label>
          <p className="text-sm">
            Use the example's field names. Limits: 12 items/jobs, 8 graph nodes
            and 32 directed edges, or 200 text / 80 pattern characters. Item
            weights must be positive; job deadlines are 1–20. Ties retain input
            order. Dynamic programming inputs: 0/1 knapsack uses whole-number
            weights and capacity up to 20, LCS and edit distance take two
            strings of up to 20 characters, and LIS takes up to 20 integers.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="primary-button"
              disabled={!playback.canMutate}
              onClick={run}
            >
              Run simulation
            </button>
            <button
              className="soft-button"
              disabled={!playback.canMutate}
              onClick={() => {
                setInput(JSON.stringify(example, null, 2));
                setError("");
              }}
            >
              Load example
            </button>
          </div>
          {error && (
            <p role="alert" className="text-red-600 dark:text-red-300">
              {error}
            </p>
          )}
        </section>
        <PlaybackControls playback={playback} cancelStep={idle} />
        <section className="neo-panel p-5 space-y-4">
          <h2 className="text-xl font-black">Simulation state</h2>
          <StateView state={playback.step.state} slug={slug} />
          <p role="status" className="font-semibold">
            {playback.step.explanation}
          </p>
          <div className="flex flex-wrap gap-4 text-sm">
            {Object.entries(playback.step.metrics ?? {}).map(
              ([name, value]) => (
                <span key={name}>
                  {name}: {value}
                </span>
              ),
            )}
          </div>
        </section>
        <div className="grid gap-6 lg:grid-cols-2">
          <CodeViewer
            algorithm={algorithm}
            step={playback.step}
            code={algorithm.code}
          />
          <ExecutionSteps
            steps={playback.steps}
            currentStep={playback.index}
            onStepClick={playback.select}
          />
        </div>
        <ComplexitySummary algorithm={algorithm} />
      </div>
    </div>
  );
}
