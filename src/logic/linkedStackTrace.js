import { LIMITS, parseNumbers } from "./validation.js";
import { buildListTrace, createListModel } from "./linkedListTrace.js";

// A stack is a singly linked list whose head is the top.
export const STACK_ANCHORS = {
  push: {
    allocate: "allocate",
    "assign-next": "link",
    "assign-head": "head",
  },
  pop: {
    start: "empty",
    locate: "mark",
    found: "mark",
    "assign-head": "advance",
    release: "release",
    complete: "complete",
  },
  peek: { start: "peek", locate: "peek", found: "peek" },
};
const SUMMARY = {
  push: (v) => `Push ${v} (insert at head, the top)`,
  pop: (v) => `Pop ${v} (remove the head, the top)`,
  peek: (v) => `Peek at the top, ${v} (read the head)`,
};

export const createStackModel = (values = [], nextIdentity = 1) =>
  createListModel(values, "singly", nextIdentity);

/** Pushes each value in order (last ends on top); returns the new top-first values. */
export function bulkPushValues(topFirst, input) {
  const values = parseNumbers(input, { maxCount: LIMITS.list });
  const room = LIMITS.list - topFirst.length;
  if (values.length > room)
    throw new Error(`Capacity is ${LIMITS.list}; ${room} positions remain.`);
  return [...values.reverse(), ...topFirst];
}

/** Stack-flavoured trace over the shared linked-list trace builder. */
export function buildStackTrace(model, operation, value, operationId) {
  if (!SUMMARY[operation]) throw new Error("Choose push, pop or peek.");
  let trace, subject;
  if (operation === "push") {
    if (model.size >= LIMITS.list)
      throw new Error(
        `Stack overflow: this visualizer holds at most ${LIMITS.list} nodes.`,
      );
    subject = value;
    trace = buildListTrace(model, "insertHead", { value, operationId });
  } else {
    if (!model.size)
      throw new Error(
        operation === "pop"
          ? "Stack underflow: the stack is empty."
          : "The stack is empty; there is no top to peek at.",
      );
    subject = model.nodes[model.head].value;
    trace = buildListTrace(model, operation === "pop" ? "delete" : "search", {
      value: subject,
      operationId,
    });
  }
  const summary = SUMMARY[operation](subject);
  // The shared list trace ends with list wording ("Insertion complete. The list..."); say it as a stack.
  const below = model.nodes[model.nodes[model.head]?.next]?.value;
  const closing = {
    push: `Push complete. ${subject} is on top, and the stack holds ${model.size + 1} ${model.size ? "values" : "value"}.`,
    pop: `Pop complete. ${subject} is removed. ${below === undefined ? "The stack is now empty." : `${below} is the new top.`}`,
    peek: `The top is ${subject}. Peek leaves the stack unchanged.`,
  }[operation];
  return {
    ...trace,
    summary,
    result: subject,
    steps: trace.steps.map((step, i, all) => ({
      ...step,
      summary,
      stack: operation,
      ...(i === all.length - 1 ? { explanation: closing } : {}),
    })),
  };
}
