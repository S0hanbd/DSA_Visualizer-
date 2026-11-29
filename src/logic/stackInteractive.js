import { validateNumbers } from "./validation.js";
// ─────────────────────────────────────────────────────────────────────────────
// Stack Operation Simulation Builders
// Each builder takes the CURRENT stack state and returns step-by-step
// animation steps for that single operation.
// ─────────────────────────────────────────────────────────────────────────────

function makeStep(array, explanation, status, opts = {}) {
  return {
    array: [...array],
    line: opts.line ?? 1,
    event: opts.event ?? null,
    status,
    explanation,
    markers: {
      operation: opts.operation ?? status,
      topIndex: opts.topIndex ?? array.length - 1,
      popping: opts.popping ?? false,
      peeking: opts.peeking ?? false,
      success: opts.success ?? true,
    },
  };
}

// ─── Push ────────────────────────────────────────────────────────────────────
export function buildPushSteps(stack, value) {
  validateNumbers([value]);
  validateNumbers(stack, { maxCount: 10 });
  const steps = [];
  let S = [...stack];
  const MAX = 10; // Let's pretend max is 10 for visualizer limits

  const push = (expl, status, opts = {}) =>
    steps.push(makeStep(S, expl, status, { ...opts, operation: "Push" }));

  push(`Push ${value}. First check that the stack has room.`, "Push", {
    line: 13,
    event: "start",
  });

  if (S.length >= MAX) {
    push(
      `The stack is full (${MAX} of ${MAX}), so ${value} cannot be pushed.`,
      "Error",
      {
        line: 15,
        success: false,
        event: "invalid",
      },
    );
    return steps;
  }

  push(`There is room, so ${value} can go on top.`, "Processing", {
    line: 18,
    event: "start",
  });
  S.push(value);
  push(
    `Push ${value}. It goes on top, so top moves to index ${S.length - 1}.`,
    "Done",
    { line: 18, event: "insert" },
  );

  return steps;
}

// ─── Pop ─────────────────────────────────────────────────────────────────────
export function buildPopSteps(stack) {
  const steps = [];
  let S = [...stack];

  const push = (expl, status, opts = {}) =>
    steps.push(makeStep(S, expl, status, { ...opts, operation: "Pop" }));

  push(`Pop the top value. First check that the stack is not empty.`, "Pop", {
    line: 23,
    event: "invalid",
  });

  if (S.length === 0) {
    push(`The stack is empty, so there is nothing to pop.`, "Error", {
      line: 25,
      success: false,
      event: "invalid",
    });
    return steps;
  }

  const poppedValue = S[S.length - 1];
  push(`The top is ${poppedValue}. It will be removed.`, "Processing", {
    line: 28,
    popping: true,
    event: "remove",
  });

  S.pop();
  push(
    S.length
      ? `Popped ${poppedValue}. Top moves down to index ${S.length - 1}.`
      : `Popped ${poppedValue}. The stack is empty now.`,
    "Done",
    { line: 29, event: "remove" },
  );

  return steps;
}

// ─── Peek ────────────────────────────────────────────────────────────────────
export function buildPeekSteps(stack) {
  const steps = [];
  let S = [...stack];

  const push = (expl, status, opts = {}) =>
    steps.push(makeStep(S, expl, status, { ...opts, operation: "Peek" }));

  push(
    `Peek at the top value. First check that the stack is not empty.`,
    "Peek",
    {
      line: 33,
      event: "peek",
    },
  );

  if (S.length === 0) {
    push(`The stack is empty, so there is no top value.`, "Error", {
      line: 35,
      success: false,
      event: "invalid",
    });
    return steps;
  }

  const topValue = S[S.length - 1];
  push(
    `The stack has values, so read the top without removing it.`,
    "Processing",
    {
      line: 38,
      peeking: true,
      event: "peek",
    },
  );
  push(`The top is ${topValue}. Nothing was removed.`, "Done", {
    line: 39,
    peeking: true,
    event: "peek",
  });

  return steps;
}

// ─── Initial Step ────────────────────────────────────────────────────────────
export function buildInitialStep(stack = []) {
  return [makeStep(stack, "The stack is ready.", "Ready")];
}
