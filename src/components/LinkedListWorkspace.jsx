import { useMemo, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Code2, History, Settings2 } from "lucide-react";
import Sidebar from "./Sidebar.jsx";
import LinkedListVisualization from "./LinkedListVisualization.jsx";
import PlaybackBar from "./PlaybackBar.jsx";
import CodeViewer from "./CodeViewer.jsx";
import ExecutionSteps from "./ExecutionSteps.jsx";
import useLinkedListPlayback from "../hooks/useLinkedListPlayback.js";
import {
  LIST_VARIANTS,
  buildListTrace,
  createListModel,
  listClassSource,
  listOperationSource,
  listComplexity,
  listValues,
} from "../logic/linkedListTrace.js";
import { LIMITS, parseNumber, parseNumbers } from "../logic/validation.js";
import "../styles/linked-list.css";

function OperationComposer({
  playback,
  operation,
  setOperation,
  position,
  setPosition,
  direction,
  setDirection,
  value,
  setValue,
  index,
  setIndex,
  error,
  onSubmit,
  refs,
}) {
  const { committed: model, canMutate } = playback;
  if (!canMutate)
    return (
      <section
        className="list-operation-summary"
        aria-label="Selected operation"
      >
        <div>
          <span className="list-eyebrow">Selected operation</span>
          <h2>{playback.step.summary}</h2>
          <p>
            {playback.pending
              ? "Finish this operation to start another."
              : "Reviewing a completed operation. Return to the latest list before editing."}
          </p>
        </div>
        {!playback.pending && (
          <button className="soft-button" onClick={playback.finish}>
            Return to latest list
          </button>
        )}
      </section>
    );
  const insert = operation === "Insert",
    needsValue = operation !== "Traverse";
  const label = insert
    ? "Value to insert"
    : operation === "Delete"
      ? "Value to delete"
      : "Target value";
  return (
    <section className="list-composer" aria-label="Choose an operation">
      <form onSubmit={onSubmit} noValidate>
        <label>
          Operation
          <select
            value={operation}
            onChange={(event) => setOperation(event.target.value)}
          >
            {["Insert", "Delete", "Search", "Traverse"].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        {insert && (
          <label>
            Position
            <select
              value={position}
              onChange={(event) => setPosition(event.target.value)}
            >
              <option>Head</option>
              <option>Tail</option>
              <option>Index</option>
            </select>
          </label>
        )}
        {needsValue && (
          <label>
            {label}
            <input
              ref={refs.value}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              inputMode="numeric"
              aria-invalid={error?.field === "value"}
              aria-describedby={
                error?.field === "value"
                  ? "list-operation-error"
                  : "list-value-help"
              }
            />
            <small id="list-value-help">Whole numbers, 0–9999</small>
          </label>
        )}
        {insert && position === "Index" && (
          <label>
            Index
            <input
              ref={refs.index}
              value={index}
              onChange={(event) => setIndex(event.target.value)}
              inputMode="numeric"
              aria-invalid={error?.field === "index"}
              aria-describedby={
                error?.field === "index"
                  ? "list-operation-error"
                  : "list-index-help"
              }
            />
            <small id="list-index-help">
              Zero-based, 0–{model.size} inclusive
            </small>
          </label>
        )}
        {operation === "Traverse" && model.variant === "doubly" && (
          <label>
            Direction
            <select
              value={direction}
              onChange={(event) => setDirection(event.target.value)}
            >
              <option>Forward</option>
              <option>Backward</option>
            </select>
          </label>
        )}
        <button type="submit" className="primary-button">
          {insert
            ? "Start insertion"
            : operation === "Delete"
              ? "Start deletion"
              : operation === "Search"
                ? "Start search"
                : "Start traversal"}
        </button>
      </form>
      <div className="list-composer-note">
        <span>
          {model.size} nodes · Visualizer limit: {LIMITS.list}
        </span>
        <span>
          {operation === "Delete"
            ? "Delete the first matching value from HEAD."
            : operation === "Search"
              ? "Stop at the first matching value from HEAD."
              : operation === "Traverse"
                ? model.variant === "circular"
                  ? "Follow NEXT for one complete cycle."
                  : `Follow ${direction === "Backward" && model.variant === "doubly" ? "PREV from TAIL" : "NEXT from HEAD"}.`
                : position === "Tail"
                  ? model.variant === "doubly"
                    ? "Uses the maintained TAIL directly."
                    : "Follows NEXT to locate the predecessor."
                  : position === "Index"
                    ? "Index n adds after the last node."
                    : "Connect the new node before moving HEAD."}
        </span>
      </div>
      {error && error.field !== "edit" && (
        <p id="list-operation-error" className="list-error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function ListCodePanel({ step, variant, operation, position, direction }) {
  const action =
    operation === "Insert"
      ? position === "Head"
        ? "insertHead"
        : position === "Tail"
          ? "insertTail"
          : "insertAt"
      : operation === "Delete"
        ? "delete"
        : operation === "Search"
          ? "search"
          : direction === "Backward" && variant.kind === "doubly"
            ? "backward"
            : "forward";
  return (
    <aside
      className="list-support-panel list-code-panel"
      id="list-panel-code"
      aria-label="Code panel"
    >
      <h2>Code for this operation</h2>
      <CodeViewer
        code={step.source || listOperationSource(action, variant.kind)}
        activeLine={step.source ? step.codeLine : null}
        language="cpp"
        clean
        wrapLongLines
      />
      <details>
        <summary>Full class and structure</summary>
        <CodeViewer
          code={listClassSource(variant.kind)}
          language="cpp"
          clean
          wrapLongLines
        />
      </details>
    </aside>
  );
}

export default function LinkedListWorkspace({ algorithm }) {
  const variant = LIST_VARIANTS[algorithm.slug],
    navigate = useNavigate();
  const initial = useMemo(
    () => createListModel([42, 18, 73], variant.kind),
    [variant.kind],
  );
  const playback = useLinkedListPlayback(initial);
  const { step, committed, canMutate, pending, playing } = playback;
  const [operation, updateOperation] = useState("Insert"),
    [position, setPosition] = useState("Head");
  const [direction, setDirection] = useState("Forward"),
    [value, setValue] = useState("25"),
    [index, setIndex] = useState("1");
  const [openPanels, setOpenPanels] = useState({
      code: false,
      history: false,
      edit: false,
      guide: false,
    }),
    [bulk, setBulk] = useState("42, 18, 73");
  const [error, setError] = useState(null),
    [undo, setUndo] = useState(null),
    [editNotice, setEditNotice] = useState("");
  const [historyReturn, setHistoryReturn] = useState(null);
  const valueRef = useRef(null),
    indexRef = useRef(null),
    bulkRef = useRef(null),
    operationSequence = useRef(0);
  const review = !pending && !canMutate;
  const complexity = listComplexity(operation, position, variant.kind);
  const setOperation = (name) => {
    updateOperation(name);
    setError(null);
  };
  const submit = (event) => {
    event.preventDefault();
    if (!canMutate) return;
    let field = "value";
    try {
      const target = operation === "Traverse" ? undefined : parseNumber(value);
      field = "index";
      const at =
        operation === "Insert" && position === "Index"
          ? parseNumber(index, { max: committed.size })
          : undefined;
      field = "value";
      const action =
        operation === "Insert"
          ? position === "Head"
            ? "insertHead"
            : position === "Tail"
              ? "insertTail"
              : "insertAt"
          : operation === "Delete"
            ? "delete"
            : operation === "Search"
              ? "search"
              : direction === "Backward" && variant.kind === "doubly"
                ? "backward"
                : "forward";
      const trace = buildListTrace(committed, action, {
        value: target,
        index: at,
        operationId: `${algorithm.slug}-${++operationSequence.current}`,
      });
      setError(null);
      setUndo(null);
      setEditNotice("");
      setHistoryReturn(null);
      playback.begin(trace);
    } catch (cause) {
      setError({ field, message: cause.message });
      (field === "index" ? indexRef : valueRef).current?.focus();
    }
  };
  const edit = (clear = false) => {
    if (!canMutate) return;
    try {
      const values = clear ? [] : parseNumbers(bulk, { maxCount: LIMITS.list });
      setUndo(committed);
      playback.replace(
        createListModel(values, variant.kind, committed.nextIdentity),
      );
      setError(null);
      setEditNotice(clear ? "List cleared." : "List replaced.");
    } catch (cause) {
      setError({ field: "edit", message: cause.message });
      bulkRef.current?.focus();
    }
  };
  const keyboard = (event) => {
    if (
      event.target.closest("input, textarea, select, button, a, summary") ||
      playback.steps.length < 2
    )
      return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      playback.select(playback.index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      playback.select(playback.index - 1);
    }
    if (event.code === "Space") {
      event.preventDefault();
      if (playing) playback.pause();
      else playback.play();
    }
  };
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
          <p>{variant.description}</p>
        </div>
        <nav className="list-type-links" aria-label="List type">
          {Object.entries(LIST_VARIANTS).map(([slug, type]) => (
            <NavLink key={slug} to={`/algorithm/${slug}`}>
              {type.name}
            </NavLink>
          ))}
        </nav>
        <label className="list-type-select">
          List type
          <select
            value={algorithm.slug}
            onChange={(event) => navigate(`/algorithm/${event.target.value}`)}
          >
            {Object.entries(LIST_VARIANTS).map(([slug, type]) => (
              <option key={slug} value={slug}>
                {type.name} linked list
              </option>
            ))}
          </select>
        </label>
      </header>

      <OperationComposer
        playback={playback}
        operation={operation}
        setOperation={setOperation}
        position={position}
        setPosition={setPosition}
        direction={direction}
        setDirection={setDirection}
        value={value}
        setValue={setValue}
        index={index}
        setIndex={setIndex}
        error={error}
        onSubmit={submit}
        refs={{ value: valueRef, index: indexRef }}
      />

      <div
        className={`list-workspace-layout ${openPanels.code ? "with-code" : ""}`}
      >
        <section
          className="list-workspace"
          aria-label="Linked list simulation"
          onKeyDown={keyboard}
        >
          <div className="list-workspace-heading">
            <div>
              <span className="list-eyebrow">
                {review
                  ? "Reviewing completed operation"
                  : pending
                    ? "Operation in progress"
                    : "Current list"}
              </span>
              <h2>{step.summary}</h2>
            </div>
            <span className="list-operation-status">{step.status}</span>
          </div>
          <LinkedListVisualization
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
          <div className="list-quiet-metrics">
            <span>
              Size <strong data-testid="list-size">{step.graph.size}</strong>
            </span>
            {step.output.length > 0 && (
              <span>
                Visited <strong>{step.output.join(" → ")}</strong>
              </span>
            )}
            {review && (
              <span>
                Current completed list:{" "}
                {listValues(committed).join(" → ") || "Empty"}
              </span>
            )}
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
            onReplay={
              !pending && playback.steps.length > 1
                ? playback.replay
                : undefined
            }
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
        {openPanels.code && (
          <ListCodePanel
            step={step}
            variant={variant}
            operation={operation}
            position={position}
            direction={direction}
          />
        )}
      </div>

      <section className="list-supporting-tools" aria-label="Supporting tools">
        <div className="list-tool-buttons">
          {[
            ["code", "Show code", Code2],
            ["history", "View history", History],
            ["edit", "Edit list", Settings2],
            ["guide", "How it works", BookOpen],
          ].map(([key, title, Icon]) => (
            <button
              key={key}
              className="soft-button"
              aria-expanded={openPanels[key]}
              aria-controls={`list-panel-${key}`}
              onClick={() => {
                setOpenPanels((current) => ({
                  ...current,
                  [key]: !current[key],
                }));
                if (key === "edit" && !openPanels.edit)
                  setBulk(listValues(committed).join(", "));
              }}
            >
              <Icon size={17} aria-hidden="true" />
              {title}
            </button>
          ))}
        </div>
        {["history", "edit", "guide"]
          .filter((panel) => openPanels[panel])
          .map((panel) => (
            <section
              className={`list-support-panel list-${panel}-panel`}
              id={`list-panel-${panel}`}
              key={panel}
              aria-label={
                panel === "history"
                  ? "Operation history"
                  : panel === "edit"
                    ? "List editor"
                    : "List guide"
              }
            >
              {panel === "history" && (
                <>
                  <h2>Operation history</h2>
                  {playback.steps.length < 2 ? (
                    <p>No operation has started yet.</p>
                  ) : (
                    <>
                      <ExecutionSteps
                        steps={playback.steps}
                        currentStep={playback.index}
                        compact
                        onStepClick={(at) => {
                          setHistoryReturn((old) => old ?? playback.index);
                          playback.select(at);
                        }}
                      />
                      {historyReturn !== null && (
                        <button
                          className="soft-button"
                          onClick={() => {
                            playback.select(historyReturn);
                            setHistoryReturn(null);
                          }}
                        >
                          Return to current step
                        </button>
                      )}
                    </>
                  )}
                  {playback.history.length > 0 && (
                    <details>
                      <summary>Completed operations</summary>
                      <ol>
                        {playback.history
                          .slice()
                          .reverse()
                          .map((entry, i) => (
                            <li key={`${entry}-${i}`}>{entry}</li>
                          ))}
                      </ol>
                    </details>
                  )}
                </>
              )}
              {panel === "edit" && (
                <>
                  <h2>Edit the current list</h2>
                  <p>
                    Use comma or space separated integers from 0 to 9999.
                    Maximum {LIMITS.list} nodes. Empty input is invalid; use
                    Clear list to make an empty list.
                  </p>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      edit();
                    }}
                  >
                    <label>
                      List values
                      <input
                        ref={bulkRef}
                        value={bulk}
                        onChange={(event) => setBulk(event.target.value)}
                        disabled={!canMutate}
                        aria-invalid={error?.field === "edit"}
                        aria-describedby="list-edit-help"
                      />
                    </label>
                    <p id="list-edit-help">
                      {!canMutate
                        ? "Finish this operation, or return to the latest list, before editing."
                        : "Replacing and clearing are separate from restarting playback."}
                    </p>
                    <div className="list-edit-actions">
                      <button className="primary-button" disabled={!canMutate}>
                        Replace list
                      </button>
                      <button
                        type="button"
                        className="soft-button"
                        disabled={!canMutate}
                        onClick={() => edit(true)}
                      >
                        Clear list
                      </button>
                      {undo && (
                        <button
                          type="button"
                          className="soft-button"
                          disabled={!canMutate}
                          onClick={() => {
                            playback.replace(undo);
                            setUndo(null);
                            setEditNotice("List edit undone.");
                          }}
                        >
                          Undo list edit
                        </button>
                      )}
                    </div>
                  </form>
                  {error?.field === "edit" && (
                    <p role="alert" className="list-error">
                      {error.message}
                    </p>
                  )}
                  {editNotice && <p role="status">{editNotice}</p>}
                </>
              )}
              {panel === "guide" && (
                <>
                  <h2>How this list works</h2>
                  <p>
                    {variant.description} HEAD and TAIL are maintained external
                    references. Indexes start at zero and follow the reachable
                    chain from HEAD.
                  </p>
                  <p>
                    {variant.kind === "doubly"
                      ? "NEXT and PREV are independent fields, updated one at a time. Completed neighboring nodes have reciprocal references; head.PREV and tail.NEXT are NULL."
                      : variant.kind === "circular"
                        ? "A nonempty list closes with tail.NEXT → head. One node has a self-loop; searching and traversal stop after one cycle."
                        : "Follow NEXT to reach each successor. The final NEXT is NULL; there are no PREV fields."}
                  </p>
                  <div
                    className="list-complexity-note"
                    role="region"
                    aria-label="Selected operation complexity"
                  >
                    <strong>
                      {operation}
                      {operation === "Insert"
                        ? ` at ${position.toLowerCase()}`
                        : ""}
                      : {complexity.time} time · {complexity.space}
                    </strong>
                    <p>
                      {complexity.reason} Stored list space is O(n). Trace
                      snapshots and rendering are excluded.
                    </p>
                  </div>
                  <details>
                    <summary>Reading the animation</summary>
                    <p>
                      New nodes are detached until their links are assigned. A
                      dashed Previous reference is a visual comparison with the
                      old assignment; each field stores only one actual
                      reference. Nodes retained by current remain visible until
                      release. Moving nodes into a row changes the layout, not
                      the graph.
                    </p>
                    <p>
                      Play advances teaching steps with reading time. Pause
                      freezes the shared animation clock. Previous and Next
                      select recorded snapshots. Restart playback keeps the
                      completed list intact. With focus on the canvas, use Space
                      to play or pause and arrow keys to step.
                    </p>
                  </details>
                </>
              )}
            </section>
          ))}
      </section>
    </div>
  );
}
