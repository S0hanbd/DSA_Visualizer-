import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar.jsx";
import CodeViewer from "../components/CodeViewer.jsx";
import ExecutionSteps from "../components/ExecutionSteps.jsx";
import ComplexitySummary from "../components/ComplexitySummary.jsx";
import PlaybackBar from "../components/PlaybackBar.jsx";
import NarrationPanel from "../components/sim/NarrationPanel.jsx";
import InputPanel from "../components/sim/InputPanel.jsx";
import { inputSchemas, toForm, toInput } from "../data/inputSchemas.js";
import usePlayback from "../hooks/usePlayback.js";
import {
  advancedBuilders,
  advancedExamples,
} from "../logic/advancedSimulations.js";
import StateView from "../components/sim/AdvancedStateView.jsx";
import { findDemoStep } from "../components/sim/stringMatchLayout.js";
import { algorithmMap } from "../data/algorithms.js";

export default function AdvancedPage() {
  const location = useLocation(),
    slug = location.pathname.split("/").at(-1);
  return <Workspace key={slug} slug={slug} />;
}
function Workspace({ slug }) {
  const algorithm = algorithmMap[slug],
    example = advancedExamples[slug],
    schema = inputSchemas[slug];
  const [form, setForm] = useState(() => toForm(schema, example)),
    [error, setError] = useState("");
  const idle = {
    status: "Ready",
    explanation: "Edit the inputs, then press Run simulation.",
    markers: {},
  };
  const playback = usePlayback(example, idle);
  const { dispatch, index, steps, playing, speed, setSpeed, select } = playback;
  const isString = ["string-matching", "rabin-karp", "kmp"].includes(slug);
  // String pages open on a real mid-run step; Run simulation still restarts at step 0.
  useEffect(() => {
    if (!isString) return;
    const steps = [idle, ...advancedBuilders[slug](example).steps];
    dispatch({ type: "begin", steps, model: example, autoplay: false });
    dispatch({ type: "select", index: findDemoStep(steps) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const run = () => {
    try {
      const data = toInput(schema, form);
      const result = advancedBuilders[slug](data);
      // Drop any unfinished or reviewed run so a new one can always start.
      dispatch({ type: "cancel", step: idle });
      dispatch({ type: "live" });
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
        <header>
          <h1 className="text-3xl font-black">{algorithm.title}</h1>
          <p className="mt-3 text-slate-600 dark:text-slate-300">
            {algorithm.description}
          </p>
        </header>
        <InputPanel
          schema={schema}
          value={form}
          onChange={setForm}
          onRun={run}
          onLoadExample={() => {
            setForm(toForm(schema, example));
            setError("");
          }}
          error={error}
        />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
          <div className="min-w-0 space-y-4">
            {isString ? (
              <StateView
                state={playback.step.state}
                slug={slug}
                metrics={playback.step.metrics}
              />
            ) : (
              <section className="neo-panel space-y-4 p-5">
                <h2 className="text-xl font-black">Simulation state</h2>
                <StateView state={playback.step.state} slug={slug} />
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
            )}
            <NarrationPanel
              narration={playback.step.explanation}
              isPlaying={playing}
            />
          </div>
          <CodeViewer
            algorithm={algorithm}
            step={playback.step}
            code={algorithm.code}
          />
        </div>
        <PlaybackBar
          isPlaying={playing}
          speed={speed}
          setSpeed={setSpeed}
          currentStep={index}
          totalSteps={steps.length}
          onPrevious={() => select(index - 1)}
          onPlay={() => dispatch({ type: "play" })}
          onPause={() => dispatch({ type: "pause" })}
          onNext={() => select(index + 1)}
          onReset={() => dispatch({ type: "reset" })}
          onReplay={() => {
            dispatch({ type: "reset" });
            dispatch({ type: "play" });
          }}
        />
        <details className="neo-panel p-2">
          <summary className="cursor-pointer p-3 font-black">Steps</summary>
          <ExecutionSteps
            steps={steps}
            currentStep={index}
            onStepClick={select}
          />
        </details>
        <ComplexitySummary algorithm={algorithm} />
      </div>
    </div>
  );
}
