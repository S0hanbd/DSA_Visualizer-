import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Code2, History } from "lucide-react";
import CodeViewer from "../components/CodeViewer.jsx";
import ComplexitySummary from "../components/ComplexitySummary.jsx";
import ExecutionSteps from "../components/ExecutionSteps.jsx";
import PlaybackBar from "../components/PlaybackBar.jsx";
import NarrationPanel from "../components/sim/NarrationPanel.jsx";
import { algorithmMap } from "../data/algorithms.js";
import { buildHashSteps, hashMethods } from "../logic/hashingSimulation.js";
import { parseNumbers } from "../logic/validation.js";
import "../styles/array-learning.css";
import "../styles/hashing.css";

export default function HashingPage() {
  const { slug } = useParams();
  const method = Object.keys(hashMethods).find(
    (id) => hashMethods[id].slug === slug,
  );
  const algorithm = algorithmMap[slug];
  return (
    <div className="array-learning">
      <nav className="learning-breadcrumb" aria-label="Algorithm navigation">
        <Link to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Algorithm catalog
        </Link>
        <span>Searching</span>
      </nav>
      <header className="learning-intro">
        <h1>{algorithm.title}</h1>
        <p>
          Hashing uses a formula to decide where each item lives, so you can go
          straight to it instead of looking through everything.
        </p>
      </header>

      <nav className="hash-methods" aria-label="Hashing method">
        {Object.values(hashMethods).map((item) => (
          <Link
            key={item.slug}
            to={`/algorithm/${item.slug}`}
            className="soft-button"
            aria-current={item.slug === slug ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <p className="hash-idea">{hashMethods[method].idea}</p>

      <HashingRun key={method} method={method} />

      <h2 className="sr-only">Complexity</h2>
      <ComplexitySummary algorithm={algorithm} />
    </div>
  );
}

function HashingRun({ method }) {
  const config = hashMethods[method];
  const functions = method === "functions";
  // Chaining has no hard limit; 12 keeps its lists readable.
  const maxKeys = method === "chaining" ? 12 : functions ? 6 : config.size;
  const [keys, setKeys] = useState(config.keys);
  const [input, setInput] = useState(config.keys.join(", "));
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(900);
  const [showCode, setShowCode] = useState(
      () => window.matchMedia?.("(min-width: 1280px)").matches ?? false,
    ),
    [showHistory, setShowHistory] = useState(false);
  const steps = useMemo(() => buildHashSteps(method, keys), [method, keys]);
  const step = steps[current] ?? steps[0];

  useEffect(() => {
    if (!playing) return undefined;
    if (current >= steps.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => setCurrent((value) => value + 1), speed);
    return () => clearTimeout(timer);
  }, [playing, current, steps.length, speed]);

  const select = (index) => {
    setPlaying(false);
    setCurrent(index);
  };
  const apply = (event) => {
    event.preventDefault();
    try {
      const values = parseNumbers(input, {
        min: functions ? 1000 : 0,
        max: 9999,
        maxCount: maxKeys,
      });
      if (!values.length) throw new Error("Enter at least one key.");
      select(0);
      setKeys(values);
      setError("");
    } catch (problem) {
      setError(problem.message);
    }
  };

  const activeLine =
    config.code
      .split("\n")
      .findIndex((line) => line.includes(`// @${step.event}`)) + 1 || undefined;

  return (
    <>
      <details className="learning-input">
        <summary>
          <span>
            <strong>{keys.length} keys</strong>
            <span className="input-preview">{keys.join(", ")}</span>
          </span>
          <span className="edit-label">Edit input</span>
        </summary>
        <form onSubmit={apply} className="input-editor">
          <label>
            Keys
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              aria-describedby="hash-input-help"
            />
          </label>
          <p id="hash-input-help">
            Up to {maxKeys}{" "}
            {functions ? "four-digit keys" : "whole numbers from 0 to 9999"},
            separated by commas or spaces. The starting keys are the lecture
            example.
          </p>
          <div className="editor-actions">
            <button type="submit" className="primary-button">
              Apply input
            </button>
            <button
              type="button"
              className="soft-button"
              onClick={() => {
                setInput(config.keys.join(", "));
                setKeys(config.keys);
                setError("");
                select(0);
              }}
            >
              Lecture example
            </button>
          </div>
          {error && (
            <p role="alert" className="input-error">
              {error}
            </p>
          )}
        </form>
      </details>

      <div className={`learning-columns ${showCode ? "with-code" : ""}`}>
        <section
          className="learning-workspace"
          aria-label="Simulation workspace"
        >
          <div className="array-stage">
            <KeyQueue keys={keys} step={step} />
            <div className="hash-calc">
              {step.calc.length ? (
                step.calc.map((line) => <code key={line}>{line}</code>)
              ) : (
                <span>The calculation for each step appears here.</span>
              )}
            </div>
            {functions ? (
              <FunctionView step={step} />
            ) : method === "chaining" ? (
              <ChainView step={step} />
            ) : (
              <TableView step={step} />
            )}
          </div>
          <div className="current-explanation">
            <NarrationPanel
              narration={step.explanation}
              label={step.status}
              isPlaying={playing}
            />
          </div>
          {!functions && (
            <div className="learning-metrics">
              <span>
                Stored <strong>{Object.keys(step.placed).length}</strong>
              </span>
              <span>
                Collisions <strong>{step.collisions}</strong>
              </span>
            </div>
          )}
          <PlaybackBar
            variant="learning"
            baseDelay={900}
            isPlaying={playing}
            speed={speed}
            setSpeed={setSpeed}
            currentStep={current}
            totalSteps={steps.length}
            onPrevious={() => select(Math.max(0, current - 1))}
            onNext={() => select(Math.min(steps.length - 1, current + 1))}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onReset={() => select(0)}
            onReplay={() => {
              setCurrent(0);
              setPlaying(true);
            }}
          />
        </section>
        {showCode && (
          <aside className="learning-code" aria-label="Code panel">
            <CodeViewer code={config.code} activeLine={activeLine} clean />
          </aside>
        )}
      </div>

      <section className="learning-tools" aria-label="Optional learning tools">
        <div className="tool-buttons">
          <button
            className="soft-button"
            aria-expanded={showCode}
            onClick={() => setShowCode((value) => !value)}
          >
            <Code2 size={17} aria-hidden="true" />
            {showCode ? "Hide code" : "Show code"}
          </button>
          <button
            className="soft-button"
            aria-expanded={showHistory}
            onClick={() => setShowHistory((value) => !value)}
          >
            <History size={17} aria-hidden="true" />
            History
          </button>
        </div>
        {showHistory && (
          <div className="learning-history">
            <ExecutionSteps
              steps={steps}
              currentStep={current}
              onStepClick={select}
            />
          </div>
        )}
      </section>
    </>
  );
}

function KeyQueue({ keys, step }) {
  return (
    <ol className="hash-keys" aria-label="Keys in insertion order">
      {keys.map((key, i) => {
        const now = i === step.keyIndex;
        const state = now
          ? "now"
          : step.placed
            ? i in step.placed
              ? "stored"
              : i < step.keyIndex
                ? "not stored"
                : "waiting"
            : i < step.keyIndex
              ? "done"
              : "waiting";
        return (
          <li key={i} data-state={state} aria-current={now || undefined}>
            <strong>{key}</strong>
            <small>{state}</small>
          </li>
        );
      })}
    </ol>
  );
}

function TableView({ step }) {
  return (
    <div className="array-items cell-items hash-table" aria-label="Hash table">
      {step.table.map((value, i) => {
        const here = i === step.slot;
        const full = step.tried.includes(i);
        const state =
          here && step.event === "place"
            ? "state-done"
            : here && step.event === "check"
              ? "state-move"
              : here
                ? "state-compare"
                : full
                  ? "state-checked"
                  : "";
        const note =
          here && step.event === "place"
            ? "stored"
            : here && step.event === "check"
              ? "full"
              : here
                ? "look"
                : full
                  ? "full"
                  : "";
        return (
          <div className={`array-item ${state}`} key={i}>
            <div className="data-cell">{value ?? ""}</div>
            <span className="cell-index">
              <span className="sr-only">box </span>
              {i}
            </span>
            <span className="cell-state">{note}</span>
          </div>
        );
      })}
    </div>
  );
}

function ChainView({ step }) {
  return (
    <ol className="hash-chains" start={0} aria-label="Hash table with lists">
      {step.table.map((chain, i) => (
        <li key={i} data-active={i === step.slot || undefined}>
          <span className="chain-index">
            <span className="sr-only">box </span>
            {i}
          </span>
          {chain.length ? (
            chain.map((value, j) => (
              <span className="chain-link" key={j}>
                {j > 0 && <span aria-hidden="true">→</span>}
                <b>{value}</b>
              </span>
            ))
          ) : (
            <span className="chain-empty">empty</span>
          )}
        </li>
      ))}
    </ol>
  );
}

function FunctionView({ step }) {
  return (
    <div className="hash-function">
      {step.lanes.map((lane) => (
        <div key={lane.label}>
          <p>{lane.label}</p>
          <div className="array-items hash-table">
            {lane.cells.map((cell, i) => (
              <div
                className={`array-item ${lane.on.includes(i) ? "state-compare" : ""}`}
                key={i}
              >
                <div className="data-cell">{cell}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="hash-address">
        Address <strong>{step.address}</strong>
      </p>
    </div>
  );
}
