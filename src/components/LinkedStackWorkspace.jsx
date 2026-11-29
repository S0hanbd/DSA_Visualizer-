import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Sidebar from "./Sidebar.jsx";
import LinkedListVisualization from "./LinkedListVisualization.jsx";
import PlaybackBar from "./PlaybackBar.jsx";
import CodeViewer from "./CodeViewer.jsx";
import ComplexitySummary from "./ComplexitySummary.jsx";
import ExecutionSteps from "./ExecutionSteps.jsx";
import useLinkedListPlayback from "../hooks/useLinkedListPlayback.js";
import { listValues } from "../logic/linkedListTrace.js";
import {
  STACK_ANCHORS,
  buildStackTrace,
  createStackModel,
} from "../logic/linkedStackTrace.js";
import { educationalSource } from "../data/educationalCode.js";
import { LIMITS, parseNumber } from "../logic/validation.js";
import "../styles/linked-list.css";

export default function LinkedStackWorkspace({ algorithm }) {
  const initial = useMemo(() => createStackModel(), []);
  const playback = useLinkedListPlayback(initial);
  const { step, committed, canMutate, pending, playing } = playback;
  const [value, setValue] = useState("7");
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
    } catch (cause) {
      setError(cause.message);
    }
  };
  const line = step.stack
    ? source.anchors[STACK_ANCHORS[step.stack][step.event]]
    : undefined;
  const values = listValues(committed);
  return (
    <div className="linked-list-page">
      <div className="list-breadcrumb">
        <Link to="/">
          <ArrowLeft size={16} aria-hidden="true" />
          Algorithm catalog
        </Link>
        <details className="list-category-menu">
          <summary>Browse categories</summary>
          <Sidebar />
        </details>
      </div>
      <header className="list-intro">
        <div>
          <h1>{algorithm.title}</h1>
          <p>{algorithm.description}</p>
        </div>
      </header>
      <section className="list-composer" aria-label="Stack operations">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            run("push");
          }}
          noValidate
        >
          <label>
            Value to push
            <input
              value={value}
              onChange={(event) => setValue(event.target.value)}
              inputMode="numeric"
              disabled={!canMutate}
              aria-invalid={
                Boolean(error) && /integer|between|number/i.test(error)
              }
            />
            <small>Whole numbers, 0–9999</small>
          </label>
          <button
            type="submit"
            className="primary-button"
            disabled={!canMutate}
          >
            Push
          </button>
          <button
            type="button"
            className="soft-button"
            disabled={!canMutate}
            onClick={() => run("pop")}
          >
            Pop
          </button>
          <button
            type="button"
            className="soft-button"
            disabled={!canMutate}
            onClick={() => run("peek")}
          >
            Peek
          </button>
          <button
            type="button"
            className="soft-button"
            disabled={!canMutate}
            onClick={() =>
              playback.replace(createStackModel([], committed.nextIdentity))
            }
          >
            Clear stack
          </button>
        </form>
        <div className="list-composer-note">
          <span>
            {committed.size} / {LIMITS.list} nodes · the head is the top
          </span>
          <span>
            Stack, top first: {values.length ? values.join(" → ") : "empty"}
          </span>
        </div>
        {error && (
          <p className="list-error" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="list-workspace" aria-label="Linked stack simulation">
        <div className="list-workspace-heading">
          <div>
            <span className="list-eyebrow">
              {pending ? "Operation in progress" : "Current stack"}
            </span>
            <h2>{pending ? step.summary : "Your current stack"}</h2>
          </div>
          <span className="list-operation-status">{step.status}</span>
        </div>
        <LinkedListVisualization
          stack
          step={step}
          previousStep={playback.previousStep}
          progress={playback.progress}
        />
        <div
          className="list-current-explanation"
          aria-live={playing ? "off" : "polite"}
          aria-atomic="true"
        >
          <p>{step.explanation}</p>
        </div>
        <PlaybackBar
          variant="linked"
          isPlaying={playing}
          speed={playback.speed}
          setSpeed={playback.setSpeed}
          currentStep={playback.index}
          totalSteps={playback.steps.length}
          onPrevious={() => playback.select(playback.index - 1)}
          onNext={() => playback.select(playback.index + 1)}
          onPlay={playback.play}
          onPause={playback.pause}
          onReset={playback.restart}
          resetLabel="Restart playback"
          disabled={playback.steps.length < 2}
        >
          {pending && (
            <>
              <button
                type="button"
                className="soft-button"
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
        </PlaybackBar>
      </section>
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
  );
}
