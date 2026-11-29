import { useMemo, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import LinkedListVisualization from "./LinkedListVisualization.jsx";
import PlaybackBar from "./PlaybackBar.jsx";
import CodeViewer from "./CodeViewer.jsx";
import ComplexitySummary from "./ComplexitySummary.jsx";
import ExecutionSteps from "./ExecutionSteps.jsx";
import NarrationPanel from "./sim/NarrationPanel.jsx";
import useLinkedListPlayback from "../hooks/useLinkedListPlayback.js";
import { listValues } from "../logic/linkedListTrace.js";
import {
  STACK_ANCHORS,
  buildStackTrace,
  bulkPushValues,
  createStackModel,
} from "../logic/linkedStackTrace.js";
import { educationalSource } from "../data/educationalCode.js";
import { LIMITS, parseNumber } from "../logic/validation.js";
import "../styles/linked-list.css";

export default function LinkedStackWorkspace({ algorithm }) {
  const initial = useMemo(() => createStackModel(), []);
  const playback = useLinkedListPlayback(initial);
  const { step, committed, canMutate, pending, playing } = playback;
  const [value, setValue] = useState("");
  const [bulk, setBulk] = useState("");
  const [error, setError] = useState("");
  const sequence = useRef(0);
  const source = useMemo(() => educationalSource(algorithm), [algorithm]);
  const run = (operation) => {
    if (!canMutate) return;
    try {
      const number = operation === "push" ? parseNumber(value) : undefined;
      playback.begin(
        buildStackTrace(
          committed,
          operation,
          number,
          `stack-${++sequence.current}`,
        ),
      );
      setError("");
      setValue("");
    } catch (cause) {
      setError(cause.message);
    }
  };
  const bulkInsert = () => {
    if (!canMutate) return;
    try {
      playback.replace(
        createStackModel(
          bulkPushValues(listValues(committed), bulk),
          committed.nextIdentity,
        ),
      );
      setBulk("");
      setError("");
    } catch (cause) {
      setError(cause.message);
    }
  };
  const replay = !pending && playback.index < playback.steps.length - 1;
  const status = pending
    ? "Operation in progress — Finish commits; Cancel restores the live model."
    : replay
      ? "Read-only replay — return to live to change the model."
      : "Live model — ready for a new operation.";
  const button = (label, handler) => (
    <button className="soft-button" disabled={!canMutate} onClick={handler}>
      {label}
    </button>
  );
  const line = step.stack
    ? source.anchors[STACK_ANCHORS[step.stack][step.event]]
    : undefined;
  return (
    <div className="mx-auto flex w-full gap-6 px-4 py-8">
      <Sidebar />
      <div className="min-w-0 flex-1 space-y-6">
        <header className="neo-panel p-6">
          <h1 className="text-3xl font-black sm:text-4xl">{algorithm.title}</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {algorithm.description}
          </p>
        </header>
        <PlaybackBar
          isPlaying={playing}
          speed={playback.speed}
          setSpeed={playback.setSpeed}
          baseDelay={1600}
          currentStep={playback.index}
          totalSteps={playback.steps.length}
          onPrevious={() => playback.select(playback.index - 1)}
          onNext={() => playback.select(playback.index + 1)}
          onPlay={playback.play}
          onPause={playback.pause}
          onReset={playback.restart}
          status={status}
        >
          {pending && (
            <>
              <button
                type="button"
                className="primary-button"
                onClick={playback.finish}
              >
                Finish operation
              </button>
              <button
                type="button"
                className="soft-button"
                onClick={playback.cancel}
              >
                Cancel operation
              </button>
            </>
          )}
          {replay && (
            <button
              type="button"
              className="primary-button"
              onClick={playback.finish}
            >
              Return to live
            </button>
          )}
        </PlaybackBar>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <section className="neo-panel p-5 space-y-4">
            <h2 className="text-xl font-black">Operations</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Model size: {committed.size}/{LIMITS.list}. Mutations are
              available at the latest completed state.
            </p>
            <label className="block text-sm font-bold">
              Value (integer 0–9999)
              <input
                className="capsule-input mt-2 w-full"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={!canMutate}
                inputMode="numeric"
                onKeyDown={(e) => {
                  if (e.key === "Enter") run("push");
                }}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {button("Push", () => run("push"))}
              {button("Pop", () => run("pop"))}
              {button("Peek", () => run("peek"))}
            </div>
            <label className="block text-sm font-bold">
              Bulk insert (comma or space separated)
              <input
                className="capsule-input mt-2 w-full"
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
                disabled={!canMutate}
              />
            </label>
            {button("Insert all", bulkInsert)}
            {button("Clear model", () => {
              playback.replace(createStackModel([], committed.nextIdentity));
              setError("");
            })}
            {error && (
              <p
                role="alert"
                className="font-semibold text-red-600 dark:text-red-300"
              >
                {error}
              </p>
            )}
          </section>
          <section
            className="neo-panel min-w-0 overflow-hidden p-3 sm:p-5"
            aria-label="Linked stack simulation"
          >
            <div className="list-scope">
              <LinkedListVisualization
                stack
                step={step}
                previousStep={playback.previousStep}
                progress={playback.progress}
              />
            </div>
            <div className="mt-4">
              <NarrationPanel
                narration={step.explanation}
                isPlaying={playing}
              />
            </div>
          </section>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <CodeViewer
            code={source.code}
            activeLine={line}
            language="cpp"
            clean
            wrapLongLines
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
