import { LIMITS, validateNumbers } from "./validation.js";

export const LIST_VARIANTS = {
  "singly-linked-list": {
    kind: "singly",
    name: "Singly",
    description:
      "Each node stores a value and a NEXT reference to its successor.",
  },
  "doubly-linked-list": {
    kind: "doubly",
    name: "Doubly",
    description:
      "Independent NEXT and PREV references connect neighboring nodes in both directions.",
  },
  "circular-linked-list": {
    kind: "circular",
    name: "Circular",
    description:
      "The final NEXT reference returns to HEAD, forming one continuous cycle.",
  },
};

export function listOrder(model) {
  const order = [],
    seen = new Set();
  let id = model.head;
  while (id && model.nodes[id] && !seen.has(id)) {
    order.push(id);
    seen.add(id);
    id = model.nodes[id].next;
  }
  return order;
}

export function createListModel(values, variant = "singly", nextIdentity = 1) {
  validateNumbers(values, { maxCount: LIMITS.list });
  const ids = values.map((_, i) => `node-${nextIdentity + i}`);
  const nodes = Object.fromEntries(
    ids.map((id, i) => [
      id,
      {
        id,
        value: values[i],
        next: ids[i + 1] ?? (variant === "circular" ? ids[0] : null),
        ...(variant === "doubly" ? { prev: ids[i - 1] ?? null } : {}),
      },
    ]),
  );
  return {
    nodes,
    head: ids[0] ?? null,
    tail: ids.at(-1) ?? null,
    size: values.length,
    variant,
    nextIdentity: nextIdentity + ids.length,
  };
}

export const listValues = (model) =>
  listOrder(model).map((id) => model.nodes[id].value);
export const listLayout = (model) =>
  Object.fromEntries(
    listOrder(model).map((id, slot) => [id, { slot, lane: 0 }]),
  );

function sourceFor(operation, variant) {
  const doubly = variant === "doubly",
    circular = variant === "circular";
  const insertion = `void insert(int value, int index) {
    if (index < 0 || index > count || count == 16) throw invalid_argument("Invalid position or full list"); // @start
    Node* newNode = new Node(value); // @allocate
    if (count == 0) {
        head = newNode; // @emptyHead
        tail = newNode; // @emptyTail
        ${circular ? "newNode->next = newNode; // @self" : "// Constructor initializes reference fields to nullptr."}
    } else if (index == 0) {
        newNode->next = head; // @headNext
        ${doubly ? "head->prev = newNode; // @headPrev" : ""}
        head = newNode; // @head
        ${circular ? "tail->next = head; // @closeHead" : ""}
    } else {
        Node* previous = ${doubly ? "index == count ? tail : head" : "head"}; // @previous
        ${doubly ? "if (index != count)" : ""}
        for (int i = 1; i < index; ++i) previous = previous->next; // @follow
        newNode->next = previous->next; // @newNext
        previous->next = newNode; // @previousNext
        ${doubly ? "newNode->prev = previous; // @newPrev\n        if (newNode->next) newNode->next->prev = newNode; // @successorPrev" : ""}
        if (index == count) tail = newNode; // @tail
    }
    ++count; // @size
}`;
  const deletion = `bool erase(int value) {
    Node* previous = ${circular ? "tail" : "nullptr"};
    Node* current = head; // @start
    for (int i = 0; i < count; ++i) {
        if (current->value == value) { // @compare
            if (count == 1) {
                head = nullptr; // @onlyHead
                tail = nullptr; // @onlyTail
            } else {
                if (current == head) head = current->next; // @head
                else previous->next = current->next; // @bypass
                if (current == tail) tail = previous; // @tail
                ${doubly ? "if (current->next) current->next->prev = current->prev; // @back\n                if (head) head->prev = nullptr; // @headPrev" : ""}
                ${circular ? "tail->next = head; // @close" : ""}
            }
            delete current; // @release
            --count; // @size
            return true; // @complete
        }
        previous = current;
        current = current->next; // @follow
    }
    return false; // @notFound
}`;
  const search = `int search(int value) {
    Node* current = head; // @start
    for (int i = 0; i < count; ++i) {
        if (current->value == value) return i; // @compare
        current = current->next; // @follow
    }
    return -1; // @notFound
}`;
  const traverse = `vector<int> traverse(${doubly ? "bool backward = false" : ""}) {
    vector<int> output;
    Node* current = ${doubly ? "backward ? tail : head" : "head"}; // @start
    for (int i = 0; i < count; ++i) {
        output.push_back(current->value); // @visit
        current = ${doubly ? "backward ? current->prev : current->next" : "current->next"}; // @follow
    }
    return output; // @complete
}`;
  const raw = operation.startsWith("insert")
    ? insertion
    : operation === "delete"
      ? deletion
      : operation === "search"
        ? search
        : traverse;
  const lines = {},
    code = raw
      .split("\n")
      .map((line, i) => {
        const event = line.match(/\/\/ @(\w+)/)?.[1];
        if (event) lines[event] = i + 1;
        return line.replace(/\s*\/\/ @\w+/, "");
      })
      .join("\n");
  return { code, lines };
}

export const listOperationSource = (operation, variant) =>
  sourceFor(operation, variant).code;

export function listClassSource(variant) {
  return `#include <bits/stdc++.h>\nusing namespace std;\n\nstruct Node {\n    int value;\n    Node* next = nullptr;${variant === "doubly" ? "\n    Node* prev = nullptr;" : ""}\n    Node(int v) : value(v) {}\n};\n\nclass List {\n    Node* head = nullptr;\n    Node* tail = nullptr;\n    int count = 0;\npublic:\n${["insertHead", "delete", "search", "forward"].map((operation) => sourceFor(operation, variant).code).join("\n\n")}\n};`;
}

export function initialListStep(model) {
  return {
    id: "ready",
    operationId: "ready",
    graph: structuredClone(model),
    layout: listLayout(model),
    originalIndexes: Object.fromEntries(
      listOrder(model).map((id, index) => [id, index]),
    ),
    variables: {},
    changed: null,
    event: "ready",
    codeLine: null,
    source: "",
    output: [],
    status: "Ready",
    explanation: "Choose an operation to explore how the references change.",
    summary: "Your current list",
    result: null,
    found: null,
    removing: null,
    newNode: null,
  };
}

/** Record reference assignments once. The renderer only reads these immutable snapshots. */
export function buildListTrace(
  input,
  operation,
  { value, index, operationId = "operation" } = {},
) {
  const model = structuredClone(input),
    steps = [],
    source = sourceFor(operation, model.variant);
  const doubly = model.variant === "doubly",
    circular = model.variant === "circular";
  const order = listOrder(model),
    layout = listLayout(model),
    variables = {},
    output = [];
  let found = null,
    removing = null,
    newNode = null;
  const insert = operation.startsWith("insert");
  if (
    ![
      "insertHead",
      "insertTail",
      "insertAt",
      "delete",
      "search",
      "forward",
      "backward",
    ].includes(operation)
  )
    throw new Error("Choose a supported list operation.");
  if (operation === "backward" && !doubly)
    throw new Error("Backward traversal requires a doubly linked list.");
  if (insert || ["delete", "search"].includes(operation))
    validateNumbers([value]);
  if (insert && model.size >= LIMITS.list)
    throw new Error(
      `This visualizer supports ${LIMITS.list} nodes. Delete a node or replace the list before inserting.`,
    );
  const position =
    operation === "insertHead"
      ? 0
      : operation === "insertTail"
        ? model.size
        : index;
  if (
    insert &&
    (!Number.isInteger(position) || position < 0 || position > model.size)
  )
    throw new Error(
      `Use a zero-based insertion index from 0 to ${model.size}.`,
    );
  const summary = insert
    ? `Insert ${value} at ${operation === "insertHead" ? "head" : operation === "insertTail" ? "tail" : `index ${position}`}`
    : operation === "delete"
      ? `Delete first matching value ${value}`
      : operation === "search"
        ? `Find the first ${value}`
        : `Traverse ${operation === "backward" ? "backward" : "forward"}`;
  const emit = (
    event,
    explanation,
    status = "Updating links",
    changed = null,
    result = null,
    codeEvent = event,
  ) => {
    steps.push({
      id: `${operationId}:${steps.length}`,
      operationId,
      operation,
      summary,
      graph: structuredClone(model),
      layout: structuredClone(layout),
      originalIndexes: Object.fromEntries(
        order.map((id, index) => [id, index]),
      ),
      variables: { ...variables },
      output: [...output],
      found,
      removing,
      newNode,
      changed,
      event,
      source: source.code,
      codeLine: source.lines[codeEvent] ?? null,
      explanation,
      status,
      result,
    });
  };
  const assign = (id, field, target, explanation, codeEvent) => {
    const holder = id === "external" ? model : model.nodes[id],
      from = holder[field];
    holder[field] = target;
    emit(
      `assign-${field}`,
      explanation,
      "Updating links",
      { id, field, from, to: target },
      null,
      codeEvent,
    );
  };
  const settle = () => {
    listOrder(model).forEach((id, slot) => {
      layout[id] = { slot, lane: 0 };
    });
    emit(
      "settle",
      "The references are connected. Move the nodes into an evenly spaced row; their identities stay the same.",
      "Settling",
    );
  };
  emit(
    "start",
    `${summary}. ${insert ? "Create a node, then update its references in order." : "Start from the appropriate endpoint."}`,
    "Ready",
  );
  if (insert) {
    const id = `node-${model.nextIdentity++}`;
    model.nodes[id] = {
      id,
      value,
      next: null,
      ...(doubly ? { prev: null } : {}),
    };
    newNode = id;
    layout[id] = { slot: Math.max(0, position - 0.5), lane: -1 };
    variables.newNode = id;
    emit(
      "allocate",
      `Create node ${value} with NULL reference fields. It is not part of the chain yet.`,
      "Creating node",
    );
    if (!model.size) {
      assign(
        "external",
        "head",
        id,
        `HEAD now references ${value}.`,
        "emptyHead",
      );
      assign(
        "external",
        "tail",
        id,
        `TAIL also references ${value}; both endpoints share this node.`,
        "emptyTail",
      );
      if (circular)
        assign(
          id,
          "next",
          id,
          `Set ${value}.NEXT to itself to close the one-node cycle.`,
          "self",
        );
    } else if (position === 0) {
      const oldHead = model.head;
      assign(
        id,
        "next",
        oldHead,
        `Point newNode.NEXT to ${model.nodes[oldHead].value}, preserving the old chain.`,
        "headNext",
      );
      if (doubly)
        assign(
          oldHead,
          "prev",
          id,
          `Point the old head's PREV to new node ${value}.`,
          "headPrev",
        );
      assign(
        "external",
        "head",
        id,
        `Move HEAD to ${value}. The new node is now reachable from HEAD.`,
        "head",
      );
      if (circular)
        assign(
          model.tail,
          "next",
          id,
          `Redirect the tail's NEXT to the new HEAD, ${value}, closing the cycle.`,
          "closeHead",
        );
    } else {
      let previous =
        doubly && position === model.size ? model.tail : model.head;
      variables.previous = previous;
      emit(
        "locate",
        doubly && position === model.size
          ? "Use the maintained TAIL reference as previous; no traversal is needed."
          : "Start previous at HEAD and locate the node before the insertion position.",
        "Traversing",
        null,
        null,
        "previous",
      );
      if (!(doubly && position === model.size))
        for (let i = 1; i < position; i++) {
          const from = previous;
          previous = model.nodes[previous].next;
          variables.previous = previous;
          emit(
            "follow-next",
            `Follow ${model.nodes[from].value}.NEXT. previous now references ${model.nodes[previous].value}.`,
            "Traversing",
            { id: from, field: "next", from, to: previous, traversal: true },
            null,
            "follow",
          );
        }
      const successor = model.nodes[previous].next;
      assign(
        id,
        "next",
        successor,
        `Set newNode.NEXT to ${successor ? model.nodes[successor].value : "NULL"} first, preserving the successor reference.`,
        "newNext",
      );
      assign(
        previous,
        "next",
        id,
        `Redirect ${model.nodes[previous].value}.NEXT to new node ${value}. The new node joins the forward chain.`,
        "previousNext",
      );
      if (doubly) {
        assign(
          id,
          "prev",
          previous,
          `Set newNode.PREV to ${model.nodes[previous].value}.`,
          "newPrev",
        );
        if (successor)
          assign(
            successor,
            "prev",
            id,
            `Redirect ${model.nodes[successor].value}.PREV to ${value}; the backward connection is now reciprocal.`,
            "successorPrev",
          );
      }
      if (position === input.size)
        assign(
          "external",
          "tail",
          id,
          `Update TAIL to the inserted node, ${value}.`,
          "tail",
        );
    }
    model.size++;
    emit(
      "size",
      `Increase the list size to ${model.size}. All required references have been assigned.`,
      "Updating links",
      { id: "external", field: "size", from: input.size, to: model.size },
    );
    settle();
    newNode = null;
    variables.newNode = null;
    variables.previous = null;
    emit(
      "complete",
      `Insertion complete. The list contains ${model.size} ${model.size === 1 ? "node" : "nodes"}.`,
      "Complete",
      null,
      "inserted",
    );
  } else {
    const backward = operation === "backward";
    let current = backward ? model.tail : model.head;
    let previous = circular ? model.tail : null;
    variables.current = current;
    if (operation === "delete") variables.previous = previous;
    emit(
      "locate",
      current
        ? `current starts at ${backward ? "TAIL" : "HEAD"}, node ${model.nodes[current].value}.`
        : "The list is empty: HEAD and TAIL are NULL.",
      "Traversing",
      null,
      null,
      "start",
    );
    for (let i = 0; i < order.length; i++) {
      const node = model.nodes[current];
      if (operation === "search" || operation === "delete") {
        const match = node.value === value;
        emit(
          "compare",
          `Compare ${node.value} ${match ? "=" : "≠"} ${value}. ${match ? "This is the first reachable match." : "Follow NEXT to continue."}`,
          "Comparing",
        );
        if (match) {
          found = operation === "search" ? current : null;
          if (operation === "search") {
            emit(
              "found",
              `Found ${value} at index ${i}. Stop at the first matching node.`,
              "Found",
              null,
              "found",
              "compare",
            );
            break;
          }
          removing = current;
          emit(
            "target",
            `Keep node ${value} visible while its neighbors bypass it.`,
            "Removing",
            null,
            null,
            "compare",
          );
          if (model.size === 1) {
            assign(
              "external",
              "head",
              null,
              "The only node is being removed. Set HEAD to NULL.",
              "onlyHead",
            );
            assign(
              "external",
              "tail",
              null,
              "Set TAIL to NULL as well. The external list references are empty.",
              "onlyTail",
            );
          } else {
            if (current === model.head)
              assign(
                "external",
                "head",
                node.next,
                `Move HEAD to ${model.nodes[node.next].value}. The removed node is retained by current.`,
                "head",
              );
            else
              assign(
                previous,
                "next",
                node.next,
                `Redirect ${model.nodes[previous].value}.NEXT to ${node.next ? model.nodes[node.next].value : "NULL"}, bypassing ${value}.`,
                "bypass",
              );
            if (current === model.tail)
              assign(
                "external",
                "tail",
                previous,
                `TAIL now references predecessor ${model.nodes[previous].value}.`,
                "tail",
              );
            if (doubly) {
              if (node.next)
                assign(
                  node.next,
                  "prev",
                  node.prev,
                  `Update the successor's PREV to ${node.prev ? model.nodes[node.prev].value : "NULL"}. This is a separate field assignment.`,
                  "back",
                );
              if (model.nodes[model.head].prev !== null)
                assign(
                  model.head,
                  "prev",
                  null,
                  "Clear the new head's PREV reference.",
                  "headPrev",
                );
            }
            if (circular)
              assign(
                model.tail,
                "next",
                model.head,
                "Point TAIL.NEXT to the current HEAD to close the remaining cycle.",
                "close",
              );
          }
          delete model.nodes[current];
          variables.current = null;
          if (variables.previous === current) variables.previous = null;
          removing = null;
          emit(
            "release",
            `Release node ${value} after it has been bypassed. Replay only shows this recorded release.`,
            "Removing",
          );
          model.size--;
          emit(
            "size",
            `Decrease the list size to ${model.size}.`,
            "Updating links",
            { id: "external", field: "size", from: input.size, to: model.size },
          );
          settle();
          variables.previous = null;
          emit(
            "complete",
            `Deletion complete. Removed the first ${value}; ${model.size} nodes remain.`,
            "Complete",
            null,
            "deleted",
          );
          break;
        }
      } else {
        output.push(node.value);
        emit(
          "visit",
          `Visit ${node.value} and append it to the traversal output.`,
          "Traversing",
        );
      }
      const from = current,
        field = backward ? "prev" : "next";
      previous = current;
      current = node[field];
      variables.current = current;
      if (operation === "delete") variables.previous = previous;
      emit(
        `follow-${field}`,
        circular && i === order.length - 1
          ? "Follow the return edge to HEAD. One cycle is complete."
          : `Follow ${node.value}.${field.toUpperCase()} to ${current ? model.nodes[current].value : "NULL"}.`,
        "Traversing",
        { id: from, field, from, to: current, traversal: true },
        null,
        "follow",
      );
    }
    if (!["found", "complete"].includes(steps.at(-1).event)) {
      const missing = operation === "search" || operation === "delete";
      emit(
        missing ? "notFound" : "complete",
        `${circular && order.length ? "Returned to HEAD — one cycle complete." : order.length ? "current reached NULL." : "The list is empty."} ${missing ? `Value ${value} not found; the list is unchanged.` : "Traversal complete."}`,
        missing ? "Not found" : "Complete",
        null,
        missing ? "not-found" : "traversed",
      );
    }
  }
  return { steps, model: structuredClone(model), summary, operationId };
}

export function listComplexity(operation, position, variant) {
  const tail = operation === "Insert" && position === "Tail";
  const head = operation === "Insert" && position === "Head";
  return {
    time: head || (tail && variant === "doubly") ? "O(1)" : "O(n)",
    reason: head
      ? "HEAD is maintained; circular insertion also updates the maintained tail's NEXT."
      : tail
        ? variant === "doubly"
          ? "This implementation uses the maintained TAIL directly."
          : "This implementation locates the predecessor by following NEXT, even though TAIL is maintained."
        : operation === "Delete"
          ? "Deleting the first matching value includes an O(n) search. Unlinking a located node uses constant space."
          : operation === "Insert"
            ? "Locating the predecessor takes O(n) in the worst case; reference assignments take O(1)."
            : "Visit at most n nodes; a circular walk stops after one cycle.",
    space: operation === "Traverse" ? "O(n) output" : "O(1) auxiliary",
  };
}
