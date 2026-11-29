import { validateNumbers } from "./validation.js";
// ─────────────────────────────────────────────────────────────────────────────
// Queue Operation Simulation Builders
// Each builder takes the CURRENT queue state and returns step-by-step
// animation steps for that single operation.
// ─────────────────────────────────────────────────────────────────────────────

const MAX = 10;

function makeStep(state, explanation, status, opts = {}) {
  return {
    array: [...state.array],
    front: state.front,
    rear: state.rear,
    line: opts.line ?? 1,
    event: opts.event ?? null,
    status,
    explanation,
    markers: {
      operation: opts.operation ?? status,
      enqueuing: opts.enqueuing ?? false,
      dequeuing: opts.dequeuing ?? false,
      success: opts.success ?? true,
    },
  };
}

// ─── Enqueue ─────────────────────────────────────────────────────────────────
export function buildEnqueueSteps(queueState, value) {
  validateNumbers([value]);
  const steps = [];
  let state = {
    array: [...queueState.array],
    front: queueState.front,
    rear: queueState.rear,
  };

  const push = (expl, status, opts = {}) =>
    steps.push(
      makeStep(state, expl, status, { ...opts, operation: "Enqueue" }),
    );

  push(`Enqueue ${value}. First check that rear can move right.`, "Enqueue", {
    line: 26,
    event: "invalid",
  });

  if (state.rear >= MAX - 1) {
    push(
      `Rear is at index ${MAX - 1}, the last slot, so ${value} cannot be added.`,
      "Error",
      { line: 27, success: false, event: "invalid" },
    );
    return steps;
  }

  push(`There is room, so ${value} can go at the rear.`, "Processing", {
    line: 29,
    event: "start",
  });

  if (state.front === -1) {
    state.front = 0; // First element inserted
  }
  state.rear++;
  state.array[state.rear] = value;

  push(`Enqueue ${value}. Rear moves to index ${state.rear}.`, "Done", {
    line: 30,
    enqueuing: true,
    event: "insert",
  });

  return steps;
}

// ─── Dequeue ─────────────────────────────────────────────────────────────────
export function buildDequeueSteps(queueState) {
  const steps = [];
  let state = {
    array: [...queueState.array],
    front: queueState.front,
    rear: queueState.rear,
  };

  const push = (expl, status, opts = {}) =>
    steps.push(
      makeStep(state, expl, status, { ...opts, operation: "Dequeue" }),
    );

  push(
    `Dequeue from the front. First check that the queue is not empty.`,
    "Dequeue",
    {
      line: 34,
      event: "remove",
    },
  );

  if (state.front === -1 || state.front > state.rear) {
    push(`The queue is empty, so there is nothing to dequeue.`, "Error", {
      line: 35,
      success: false,
      event: "remove",
    });
    return steps;
  }

  const dequeuedValue = state.array[state.front];
  push(`The front is ${dequeuedValue}. It will be removed.`, "Processing", {
    line: 37,
    dequeuing: true,
    event: "remove",
  });

  state.array[state.front] = null; // Clear the visually dequeued spot
  state.front++;

  push(
    `Dequeued ${dequeuedValue}. Front moves to index ${state.front}.`,
    "Done",
    {
      line: 38,
      event: "remove",
    },
  );

  return steps;
}

// ─── Initial Step ────────────────────────────────────────────────────────────
export function buildInitialQueueStep() {
  const initialState = { array: Array(MAX).fill(null), front: -1, rear: -1 };
  return [makeStep(initialState, "The queue is ready.", "Ready")];
}
