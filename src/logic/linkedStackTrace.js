import { LIMITS } from "./validation.js";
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
  return {
    ...trace,
    summary,
    result: subject,
    steps: trace.steps.map((step) => ({ ...step, summary, stack: operation })),
  };
}
