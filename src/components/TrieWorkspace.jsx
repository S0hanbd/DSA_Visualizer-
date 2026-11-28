import { useState } from "react";
import Sidebar from "./Sidebar.jsx";
import CodeViewer from "./CodeViewer.jsx";
import ComplexitySummary from "./ComplexitySummary.jsx";
import ExecutionSteps from "./ExecutionSteps.jsx";
import PlaybackControls from "./PlaybackControls.jsx";
import TrieVisualization from "./TrieVisualization.jsx";
import usePlayback from "../hooks/usePlayback.js";
import {
  TRIE_LIMITS,
  buildTrieDeleteResult,
  buildTrieInsertResult,
  buildTrieSearchResult,
  buildTrieStartsWithResult,
  createTrie,
  trieNodeCount,
  trieWords,
} from "../logic/trieInteractive.js";

const SAMPLE = ["car", "card", "care", "cat", "dog"];
const ready = (model) => ({
  trie: model,
  status: "Ready",
  explanation: "Trie ready. Insert words, then search or check a prefix.",
  event: "start",
  markers: {},
});

export default function TrieWorkspace({ algorithm }) {
  const initial = createTrie();
  const playback = usePlayback(initial, ready(initial));
  const { committed: model, step, canMutate, begin, dispatch } = playback;
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const words = trieWords(model);
  const run = (operation) => {
    if (!canMutate) return;
    setError("");
    try {
      let result;
      if (operation === "insert") result = buildTrieInsertResult(model, value);
      else if (operation === "delete")
        result = buildTrieDeleteResult(model, value);
      else if (operation === "search")
        result = buildTrieSearchResult(model, value);
      else result = buildTrieStartsWithResult(model, value);
      begin(
        [ready(model), ...result.steps],
        result.finalModel ?? model,
        `${operation}: ${result.word ?? value.trim().toLowerCase()}`,
      );
      setValue("");
    } catch (cause) {
      setError(cause.message);
    }
  };
  const loadSample = () => {
    if (!canMutate) return;
    let next = createTrie();
    for (const word of SAMPLE)
      next = buildTrieInsertResult(next, word).finalModel;
    dispatch({ type: "clear", model: next, step: ready(next) });
    setError("");
  };
  const clear = () => {
    const empty = createTrie();
    dispatch({ type: "clear", model: empty, step: ready(empty) });
    setError("");
  };
  const button = (label, handler) => (
    <button className="soft-button" disabled={!canMutate} onClick={handler}>
      {label}
    </button>
  );
  return (
    <div className="mx-auto flex w-full gap-6 px-4 py-8">
      <Sidebar />
      <div className="min-w-0 flex-1 space-y-6">
        <header className="neo-panel p-6">
          <p className="muted-label">{algorithm.category}</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            {algorithm.title}
          </h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {algorithm.description}
          </p>
        </header>
        <PlaybackControls playback={playback} cancelStep={ready(model)} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <section className="neo-panel p-5 space-y-4">
            <h2 className="text-xl font-black">Operations</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {words.length} {words.length === 1 ? "word" : "words"},{" "}
              {trieNodeCount(model) - 1}/{TRIE_LIMITS.nodes - 1} letter nodes.
              Mutations are available at the latest completed state.
            </p>
            <label className="block text-sm font-bold">
              Word or prefix (letters a–z, up to {TRIE_LIMITS.wordLength})
              <input
                className="capsule-input mt-2 w-full"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={!canMutate}
                autoCapitalize="none"
                spellCheck="false"
                onKeyDown={(e) => {
                  if (e.key === "Enter") run("insert");
                }}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {button("Insert", () => run("insert"))}
              {button("Search", () => run("search"))}
              {button("Starts with", () => run("startsWith"))}
              {button("Delete", () => run("delete"))}
            </div>
            <div className="flex flex-wrap gap-2">
              {button("Load sample words", loadSample)}
              {button("Clear model", clear)}
            </div>
            {error && (
              <p
                role="alert"
                className="font-semibold text-red-600 dark:text-red-300"
              >
                {error}
              </p>
            )}
            <div aria-label="Stored words">
              <p className="text-sm font-bold">Stored words</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 break-words">
                {words.length ? words.join(", ") : "None yet."}
              </p>
            </div>
            {playback.history.length > 0 && (
              <details>
                <summary className="font-bold cursor-pointer">
                  Operation history
                </summary>
                <ol className="mt-2 space-y-1 text-sm">
                  {playback.history.map((entry, i) => (
                    <li key={i}>{entry}</li>
                  ))}
                </ol>
              </details>
            )}
          </section>
          <section
            className="neo-panel min-w-0 overflow-hidden p-3 sm:p-5"
            aria-label="Structure visualization"
          >
            <TrieVisualization trie={step.trie} markers={step.markers} />
            <p
              role="status"
              className="mt-4 rounded-xl bg-slate-100 dark:bg-slate-800 p-4 text-sm font-semibold break-words"
            >
              {step.explanation}
            </p>
          </section>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <CodeViewer
            algorithm={algorithm}
            step={step}
            code={algorithm.code}
            language={algorithm.language}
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
