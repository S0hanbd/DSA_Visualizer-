import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, Code2, History } from "lucide-react";
import CodeViewer from "../components/CodeViewer.jsx";
import ComplexitySummary from "../components/ComplexitySummary.jsx";
import ExecutionSteps from "../components/ExecutionSteps.jsx";
import HuffmanTree from "../components/HuffmanTree.jsx";
import PlaybackBar from "../components/PlaybackBar.jsx";
import NarrationPanel from "../components/sim/NarrationPanel.jsx";
import { algorithmMap } from "../data/algorithms.js";
import {
  buildHuffman,
  canvasSize,
  huffmanCode,
  huffmanExamples,
  parseText,
  parseWeights,
  symbolName,
} from "../logic/huffmanSimulation.js";
import "../styles/array-learning.css";
import "../styles/huffman.css";

const PHASES = [
  ["count", "Count"],
  ["build", "Build the tree"],
  ["codes", "Find codes"],
  ["encode", "Write message"],
  ["compare", "Compare size"],
];

// The slide's three trees for the same weights: only the shape differs.
const SHAPES = [
  ["Balanced", [["2", "3"], ["5", "11"]], 42],
  ["Heavy ones deep", ["2", ["11", ["3", "5"]]], 48],
  ["Heavy ones high", ["11", ["5", ["2", "3"]]], 36],
];

function shapeTree(shape) {
  const nodes = {};
  const add = (item) => {
    if (typeof item === "string") {
      nodes[item] = { id: item, symbol: "", weight: Number(item) };
      return item;
    }
    const [left, right] = item.map(add);
    const id = `(${left} ${right})`;
    const weight = nodes[left].weight + nodes[right].weight;
    nodes[id] = { id, weight, left, right };
    return id;
  };
  return { nodes, root: add(shape) };
}

export default function HuffmanPage() {
  const algorithm = algorithmMap.huffman;
  const [source, setSource] = useState(huffmanExamples.apple);
  const [run, setRun] = useState(0);
  const load = (next) => {
    setSource(next);
    setRun((value) => value + 1);
  };

  return (
    <div className="array-learning">
      <nav className="learning-breadcrumb" aria-label="Algorithm navigation">
        <Link to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Algorithm catalog
        </Link>
        <span>Greedy</span>
      </nav>
      <header className="learning-intro">
        <h1>{algorithm.title}</h1>
        <p>
          Huffman coding shrinks a message: characters used often get short
          codes, rare ones get longer codes.
        </p>
      </header>

      <HuffmanInput source={source} onLoad={load} />
      <HuffmanRun key={run} source={source} />

      <details className="learning-guide">
        <summary>Why the shape of the tree matters</summary>
        <div>
          <p>
            Each tree below holds the same weights 2, 3, 5 and 11. Multiply
            every weight by how many branches lead down to it, then add: this is
            the weighted path length P. Huffman always builds a tree with the
            smallest P.
          </p>
          <div className="huff-shapes">
            {SHAPES.map(([name, shape, total]) => {
              const { nodes, root } = shapeTree(shape);
              const size = canvasSize(nodes, root, 4);
              return (
                <figure key={name}>
                  <HuffmanTree
                    nodes={nodes}
                    step={{ forest: [root], path: [], picked: [] }}
                    duration={0}
                    label={`${name}: weighted path length ${total}`}
                    {...size}
                  />
                  <figcaption>
                    {name}: <strong>P = {total}</strong>
                  </figcaption>
                </figure>
              );
            })}
          </div>
          <p>
            Huffman&apos;s method (David Huffman, 1952) is used inside ZIP and
            GZIP files, JPEG and PNG images, and MP3 audio.
          </p>
        </div>
      </details>

      <h2 className="sr-only">Complexity</h2>
      <ComplexitySummary algorithm={algorithm} />
    </div>
  );
}

function HuffmanInput({ source, onLoad }) {
  const [mode, setMode] = useState("text");
  const [draft, setDraft] = useState(source.text);
  const [error, setError] = useState("");

  const choose = (example) => {
    setMode(example.text ? "text" : "weights");
    setDraft(example.text ?? example.weights);
    setError("");
    onLoad(example);
  };
  const apply = (event) => {
    event.preventDefault();
    try {
      if (mode === "text") onLoad({ text: parseText(draft) });
      else {
        parseWeights(draft);
        onLoad({ weights: draft });
      }
      setError("");
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <>
      <div className="huff-examples" role="group" aria-label="Lecture examples">
        {Object.values(huffmanExamples).map((example) => (
          <button
            key={example.label}
            type="button"
            className="soft-button"
            aria-pressed={source === example}
            onClick={() => choose(example)}
          >
            {example.label}
          </button>
        ))}
      </div>
      <details className="learning-input">
        <summary>
          <span>
            <strong>{source.text ? "Message" : "Weights"}</strong>
            <span className="input-preview">
              {source.text ?? source.weights}
            </span>
          </span>
          <span className="edit-label">Edit input</span>
        </summary>
        <form onSubmit={apply} className="input-editor">
          <label>
            {mode === "text" ? "Message to compress" : "Letters and weights"}
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-describedby="huff-input-help"
            />
          </label>
          <label>
            Input type
            <select
              value={mode}
              onChange={(event) => {
                const next = event.target.value;
                setMode(next);
                setDraft(
                  next === "text"
                    ? huffmanExamples.apple.text
                    : huffmanExamples.letters.weights,
                );
                setError("");
              }}
            >
              <option value="text">A message</option>
              <option value="weights">Weights</option>
            </select>
          </label>
          <p id="huff-input-help">
            {mode === "text"
              ? "Up to 24 characters, with 2 to 10 different ones."
              : "2 to 10 items from 1 to 999, like A:22, B:5 or just 1, 2, 3."}
          </p>
          <div className="editor-actions">
            <button type="submit" className="primary-button">
              Apply input
            </button>
          </div>
          {error && (
            <p role="alert" className="input-error">
              {error}
            </p>
          )}
        </form>
      </details>
    </>
  );
}

function HuffmanRun({ source }) {
  const trace = useMemo(() => buildHuffman(source), [source]);
  const { steps, nodes, items, root } = trace;
  const [current, setCurrent] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1100);
  const [showCode, setShowCode] = useState(
      () => window.matchMedia?.("(min-width: 1280px)").matches ?? false,
    ),
    [showHistory, setShowHistory] = useState(false);
  const reduce = useReducedMotion();
  const step = steps[current] ?? steps[0];
  const size = canvasSize(nodes, root, items.length);
  // Movement always finishes well before the next step starts.
  const duration = reduce ? 0 : Math.min(0.65, (speed / 1000) * 0.55);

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
  const activeLine =
    huffmanCode
      .split("\n")
      .findIndex((line) => line.includes(`// @${step.event}`)) + 1 || undefined;
  const building = step.phase === "count" || step.phase === "build";

  return (
    <>
      <ol className="huff-phases" aria-label="Stages">
        {PHASES.map(([id, name]) => {
          const first = steps.findIndex((item) => item.phase === id);
          return first < 0 ? null : (
            <li key={id}>
              <button
                type="button"
                aria-current={step.phase === id ? "step" : undefined}
                onClick={() => select(first)}
              >
                {name}
              </button>
            </li>
          );
        })}
      </ol>

      <div className={`learning-columns ${showCode ? "with-code" : ""}`}>
        <section
          className="learning-workspace"
          aria-label="Simulation workspace"
        >
          <div className="array-stage">
            {source.text && (
              <Message
                text={source.text}
                step={step}
                codes={trace.finalCodes}
              />
            )}
            <p className="huff-caption">
              {building
                ? "Line of trees, smallest on the left"
                : "The finished Huffman tree"}
            </p>
            <HuffmanTree
              nodes={nodes}
              step={step}
              duration={duration}
              label={`${step.status}. ${step.explanation}`}
              {...size}
            />
            <CodeTable items={items} step={step} nodes={nodes} />
          </div>
          <div className="current-explanation">
            <NarrationPanel
              narration={step.explanation}
              label={step.status}
              isPlaying={playing}
            />
          </div>
          <PlaybackBar
            variant="learning"
            baseDelay={1100}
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
          {step.compare && <Compare trace={trace} text={source.text} />}
        </section>
        {showCode && (
          <aside className="learning-code" aria-label="Code panel">
            <CodeViewer code={huffmanCode} activeLine={activeLine} clean />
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

/** The message, letter by letter; codes appear under letters once encoded. */
function Message({ text, step, codes }) {
  return (
    <ol className="huff-message" aria-label="Message">
      {[...text].map((symbol, i) => (
        <li
          key={i}
          aria-current={i === step.charIndex || undefined}
          data-done={i < step.encoded || undefined}
        >
          <b>{symbol === " " ? "␣" : symbol}</b>
          <code>{i < step.encoded ? codes[symbol] : " "}</code>
        </li>
      ))}
    </ol>
  );
}

/** One column per character, so it sits under the tree and fills in view. */
function CodeTable({ items, step, nodes }) {
  const box = useRef(null);
  const active = step.path.at(-1);
  useEffect(() => {
    const cell = box.current.querySelector("td[data-active]");
    if (cell)
      box.current.scrollLeft = cell.offsetLeft - box.current.clientWidth / 2;
  }, [active]);
  const row = (title, cell) => (
    <tr>
      <th scope="row">{title}</th>
      {items.map(({ symbol }) => (
        <td key={symbol} data-active={active === symbol || undefined}>
          {cell(symbol)}
        </td>
      ))}
    </tr>
  );
  return (
    <div
      className="huff-table"
      ref={box}
      tabIndex={0}
      role="group"
      aria-label="Code table, scrolls sideways"
    >
      <table>
        <caption className="sr-only">Code table</caption>
        <tbody>
          {row("Character", (symbol) => (
            <b>{symbolName(symbol)}</b>
          ))}
          {row("Weight", (symbol) =>
            step.counts ? (step.counts[symbol] ?? 0) : nodes[symbol].weight,
          )}
          {row("Code", (symbol) => (
            <code>{step.codes[symbol] ?? "?"}</code>
          ))}
          {row("Bits", (symbol) => step.codes[symbol]?.length ?? "?")}
        </tbody>
      </table>
    </div>
  );
}

function Compare({ trace, text }) {
  const largest = Math.max(...trace.sizes.map((size) => size.bits));
  const stream = (label) =>
    [...text]
      .map((symbol) =>
        label === "ASCII"
          ? symbol.charCodeAt(0).toString(2).padStart(8, "0")
          : label === "Huffman"
            ? trace.finalCodes[symbol]
            : trace.fixedCodes[symbol],
      )
      .join(" ");
  return (
    <div className="huff-compare">
      <h2>Total size in bits</h2>
      <ul>
        {trace.sizes.map(({ label, width, bits }) => (
          <li key={label} data-best={label === "Huffman" || undefined}>
            <span>
              {label}
              <small>
                {width ? `${width} bits each` : "short for common ones"}
              </small>
            </span>
            <span className="huff-bar">
              <i style={{ width: `${(bits / largest) * 100}%` }} />
            </span>
            <strong>{bits}</strong>
            {text && <code>{stream(label)}</code>}
          </li>
        ))}
      </ul>
      {!text && (
        <p>
          P ={" "}
          {trace.items
            .map((x) => `${x.weight}×${trace.finalCodes[x.symbol].length}`)
            .join(" + ")}{" "}
          = <strong>{trace.pathLength}</strong>
        </p>
      )}
    </div>
  );
}
