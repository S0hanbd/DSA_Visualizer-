import { LIMITS, validateNumbers } from "./validation.js";
const countNodes = (root) =>
  root ? 1 + countNodes(root.left) + countNodes(root.right) : 0;
const validateInsert = (root, values) =>
  validateNumbers(values, {
    maxCount: Math.max(0, LIMITS.tree - countNodes(root)),
  });
// Stable IDs belong to nodes, never to their current position.
export const uuidv4 = () =>
  Math.random().toString(36).substring(2, 9) + Date.now().toString(36);

// ─── LAYOUT HELPER ───────────────────────────────────────────────────────────
// Calculates x,y coordinates for the tree nodes to render nicely.
export function calculateTreeLayout(root) {
  if (!root) return null;

  // Create a deep copy of the tree to avoid mutating past steps
  const cloneTree = (node) => {
    if (!node) return null;
    return {
      ...node,
      left: cloneTree(node.left),
      right: cloneTree(node.right),
    };
  };

  const newRoot = cloneTree(root);

  // Inorder rank provides linear-width spacing even for a skewed tree.
  let rank = 0;
  const place = (node, depth) => {
    if (!node) return;
    place(node.left, depth + 1);
    node.x = rank++ * 64;
    node.y = depth * 70;
    place(node.right, depth + 1);
  };
  place(newRoot, 0);
  const center = newRoot.x;
  const centerNodes = (node) => {
    if (!node) return;
    node.x -= center;
    centerNodes(node.left);
    centerNodes(node.right);
  };
  centerNodes(newRoot);

  return newRoot;
}

function cloneNode(node) {
  if (!node) return null;
  return { ...node, left: cloneNode(node.left), right: cloneNode(node.right) };
}

// ─── BST INSERT ──────────────────────────────────────────────────────────────
export function buildBSTInsertSteps(root, values) {
  validateInsert(root, values);
  const steps = [];
  let currentRoot = cloneNode(root);

  const pushStep = (msg, comparing = [], inserted = null, event = null) => {
    steps.push({
      tree: calculateTreeLayout(currentRoot),
      explanation: msg,
      event,
      markers: { comparing, inserted },
    });
  };

  if (!currentRoot && values.length > 0) {
    pushStep("The tree is empty.", [], null, "start");
  }

  for (const val of values) {
    const newNode = { id: uuidv4(), val, left: null, right: null, height: 1 };

    if (!currentRoot) {
      currentRoot = newNode;
      pushStep(
        `Insert ${val} as the root. The tree was empty.`,
        [],
        newNode.id,
        "insert",
      );
      continue;
    }

    let curr = currentRoot;
    let parent = null;
    let isLeft = false;

    while (curr) {
      pushStep(`Compare ${val} with ${curr.val}.`, [curr.id], null, "compare");
      parent = curr;
      if (val < curr.val) {
        pushStep(
          `${val} is less than ${curr.val}, so go left.`,
          [curr.id],
          null,
          "visit",
        );
        curr = curr.left;
        isLeft = true;
      } else {
        pushStep(
          `${val} is not less than ${curr.val}, so go right.`,
          [curr.id],
          null,
          "visit",
        );
        curr = curr.right;
        isLeft = false;
      }
    }

    if (isLeft) {
      parent.left = newNode;
    } else {
      parent.right = newNode;
    }

    pushStep(`Empty spot found. Insert ${val} here.`, [], newNode.id, "insert");
  }

  return steps;
}

// ─── AVL INSERT ──────────────────────────────────────────────────────────────
export function buildAVLInsertSteps(root, values) {
  validateInsert(root, values);
  const steps = [];
  let currentRoot = cloneNode(root);

  const pushStep = (msg, comparing = [], inserted = null, event = null) => {
    // Rotations change the tree, so their nodes are marked as changing.
    const rotating = event === "rotateLeft" || event === "rotateRight";
    steps.push({
      tree: calculateTreeLayout(currentRoot),
      explanation: msg,
      event,
      markers: {
        comparing: rotating ? [] : comparing,
        swapping: rotating ? comparing : [],
        inserted,
      },
    });
  };

  const getHeight = (n) => (n ? n.height : 0);
  const updateHeight = (n) => {
    if (n) n.height = 1 + Math.max(getHeight(n.left), getHeight(n.right));
  };
  const getBalance = (n) => (n ? getHeight(n.left) - getHeight(n.right) : 0);

  const leftRotate = (x) => {
    const y = x.right;
    const T2 = y.left;
    y.left = x;
    x.right = T2;
    updateHeight(x);
    updateHeight(y);
    return y;
  };

  const rightRotate = (y) => {
    const x = y.left;
    const T2 = x.right;
    x.right = y;
    y.left = T2;
    updateHeight(y);
    updateHeight(x);
    return x;
  };

  if (!currentRoot && values.length > 0) {
    pushStep("The tree is empty.", [], null, "start");
  }

  for (const val of values) {
    const newNode = { id: uuidv4(), val, left: null, right: null, height: 1 };

    if (!currentRoot) {
      currentRoot = newNode;
      pushStep(
        `Insert ${val} as the root. The tree was empty.`,
        [],
        newNode.id,
        "insert",
      );
      continue;
    }

    let curr = currentRoot;
    const path = [];
    while (curr) {
      path.push(curr);
      pushStep(`Compare ${val} with ${curr.val}.`, [curr.id], null, "compare");
      if (val < curr.val) {
        pushStep(
          `${val} is less than ${curr.val}, so go left.`,
          [curr.id],
          null,
          "visit",
        );
        if (!curr.left) {
          curr.left = newNode;
          break;
        }
        curr = curr.left;
      } else {
        pushStep(
          `${val} is not less than ${curr.val}, so go right.`,
          [curr.id],
          null,
          "visit",
        );
        if (!curr.right) {
          curr.right = newNode;
          break;
        }
        curr = curr.right;
      }
    }

    pushStep(`Empty spot found. Insert ${val} here.`, [], newNode.id, "insert");

    for (let i = path.length - 1; i >= 0; i--) {
      const node = path[i];
      updateHeight(node);
      const balance = getBalance(node);

      if (balance > 1 || balance < -1) {
        const parent = i > 0 ? path[i - 1] : null;
        const isLeftChild = parent ? parent.left === node : false;

        if (balance > 1) {
          const leftChildBalance = getBalance(node.left);
          if (leftChildBalance >= 0) {
            pushStep(
              `Node ${node.val} is unbalanced (balance ${balance}). Its left child ${node.left.val} is not right-heavy, so rotate right.`,
              [node.id, node.left.id],
              null,
              "balance",
            );
            const newSubtreeRoot = rightRotate(node);
            if (!parent) {
              currentRoot = newSubtreeRoot;
            } else if (isLeftChild) {
              parent.left = newSubtreeRoot;
            } else {
              parent.right = newSubtreeRoot;
            }
            pushStep(
              `Rotated right around ${node.val}. ${newSubtreeRoot.val} is the new subtree root.`,
              [newSubtreeRoot.id],
              null,
              "rotateRight",
            );
          } else {
            pushStep(
              `Node ${node.val} is unbalanced (balance ${balance}). Its left child ${node.left.val} is right-heavy, so rotate left, then right.`,
              [node.id, node.left.id],
              null,
              "balance",
            );
            pushStep(
              `Rotate left around ${node.left.val} first.`,
              [node.left.id, node.left.right.id],
              null,
              "rotateLeft",
            );
            node.left = leftRotate(node.left);
            pushStep(
              `Rotated left. Now rotate right around ${node.val}.`,
              [node.id, node.left.id],
              null,
              "rotateLeft",
            );
            const newSubtreeRoot = rightRotate(node);
            if (!parent) {
              currentRoot = newSubtreeRoot;
            } else if (isLeftChild) {
              parent.left = newSubtreeRoot;
            } else {
              parent.right = newSubtreeRoot;
            }
            pushStep(
              `Rotated right around ${node.val}. The double rotation is done.`,
              [newSubtreeRoot.id],
              null,
              "rotateRight",
            );
          }
        } else if (balance < -1) {
          const rightChildBalance = getBalance(node.right);
          if (rightChildBalance <= 0) {
            pushStep(
              `Node ${node.val} is unbalanced (balance ${balance}). Its right child ${node.right.val} is not left-heavy, so rotate left.`,
              [node.id, node.right.id],
              null,
              "balance",
            );
            const newSubtreeRoot = leftRotate(node);
            if (!parent) {
              currentRoot = newSubtreeRoot;
            } else if (isLeftChild) {
              parent.left = newSubtreeRoot;
            } else {
              parent.right = newSubtreeRoot;
            }
            pushStep(
              `Rotated left around ${node.val}. ${newSubtreeRoot.val} is the new subtree root.`,
              [newSubtreeRoot.id],
              null,
              "rotateLeft",
            );
          } else {
            pushStep(
              `Node ${node.val} is unbalanced (balance ${balance}). Its right child ${node.right.val} is left-heavy, so rotate right, then left.`,
              [node.id, node.right.id],
              null,
              "balance",
            );
            pushStep(
              `Rotate right around ${node.right.val} first.`,
              [node.right.id, node.right.left.id],
              null,
              "rotateRight",
            );
            node.right = rightRotate(node.right);
            pushStep(
              `Rotated right. Now rotate left around ${node.val}.`,
              [node.id, node.right.id],
              null,
              "rotateRight",
            );
            const newSubtreeRoot = leftRotate(node);
            if (!parent) {
              currentRoot = newSubtreeRoot;
            } else if (isLeftChild) {
              parent.left = newSubtreeRoot;
            } else {
              parent.right = newSubtreeRoot;
            }
            pushStep(
              `Rotated left around ${node.val}. The double rotation is done.`,
              [newSubtreeRoot.id],
              null,
              "rotateLeft",
            );
          }
        }
      }
    }
    pushStep(
      `Insert ${val} is done. Heights are updated and the tree is balanced.`,
      [],
      newNode.id,
      "complete",
    );
  }

  return steps;
}

export function buildAVLInsertResult(root, values) {
  const steps = buildAVLInsertSteps(root, values);
  return { steps, finalModel: cloneNode(steps.at(-1)?.tree ?? root) };
}

// ─── TRAVERSALS ──────────────────────────────────────────────────────────────
export function buildTraversalSteps(root, type) {
  const steps = [];
  const history = [];
  const layout = calculateTreeLayout(root);

  const pushStep = (msg, activeNodeId = null, event = "visit") => {
    steps.push({
      tree: layout, // traversal reuses the immutable layout
      explanation: msg,
      status: "Traversing",
      event: event === "visit" && type === "level" ? "level" : event,
      markers: {
        active: activeNodeId,
        history: [...history],
      },
    });
  };

  if (!root) {
    pushStep("The tree is empty, so there is nothing to visit.", null, "start");
    return steps;
  }

  const traverse = (node) => {
    if (!node) return;

    pushStep(`Visit ${node.val}.`, node.id);

    if (type === "pre") {
      history.push(node.val);
      pushStep(`Pre-order: output ${node.val} before its children.`, node.id);
    }

    if (node.left) {
      pushStep(`Go left from ${node.val} to ${node.left.val}.`, node.left.id);
      traverse(node.left);
      pushStep(`Back at ${node.val} after the left subtree.`, node.id);
    }

    if (type === "in") {
      history.push(node.val);
      pushStep(`In-order: output ${node.val} between its subtrees.`, node.id);
    }

    if (node.right) {
      pushStep(
        `Go right from ${node.val} to ${node.right.val}.`,
        node.right.id,
      );
      traverse(node.right);
      pushStep(`Back at ${node.val} after the right subtree.`, node.id);
    }

    if (type === "post") {
      history.push(node.val);
      pushStep(`Post-order: output ${node.val} after its children.`, node.id);
    }
  };

  if (type === "level") {
    const queue = [root];
    for (let head = 0; head < queue.length; head++) {
      const node = queue[head];
      history.push(node.val);
      pushStep(`Level order: output ${node.val}.`, node.id);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    pushStep(`Level order is done: ${history.join(", ")}.`, null, "complete");
    return steps;
  }
  pushStep(`Start ${type}-order traversal at the root.`, null, "start");
  traverse(root);
  pushStep(`Traversal is done: ${history.join(", ")}.`, null, "complete");

  return steps;
}

// ─── RED-BLACK TREE ──────────────────────────────────────────────────────────
// A working copy carries parent links and a shared black NIL sentinel (CLRS).
// Every recorded step stores a plain snapshot, so the model never holds cycles.
const RED = "red",
  BLACK = "black";

function rbSession(root) {
  const NIL = { color: BLACK, nil: true };
  NIL.left = NIL.right = NIL.parent = NIL;
  const build = (node, parent) => {
    if (!node) return NIL;
    const copy = {
      id: node.id,
      val: node.val,
      color: node.color ?? BLACK,
      parent,
    };
    copy.left = build(node.left, copy);
    copy.right = build(node.right, copy);
    return copy;
  };
  const t = { root: build(root, NIL) };
  const plain = (n) =>
    n === NIL
      ? null
      : {
          id: n.id,
          val: n.val,
          color: n.color,
          height: 1,
          left: plain(n.left),
          right: plain(n.right),
        };
  const steps = [];
  const ids = (list) => list.filter((n) => n !== NIL).map((n) => n.id);
  const push = (event, explanation, markers = {}) =>
    steps.push({
      tree: calculateTreeLayout(plain(t.root)),
      explanation,
      event,
      markers: {
        comparing: ids(markers.comparing ?? []),
        swapping: ids(markers.swapping ?? []),
        inserted: markers.inserted ?? null,
        active: markers.active ?? null,
      },
    });
  const replaceChild = (parent, oldChild, newChild) => {
    if (parent === NIL) t.root = newChild;
    else if (parent.left === oldChild) parent.left = newChild;
    else parent.right = newChild;
  };
  const rotateLeft = (x) => {
    const y = x.right;
    x.right = y.left;
    if (y.left !== NIL) y.left.parent = x;
    y.parent = x.parent;
    replaceChild(x.parent, x, y);
    y.left = x;
    x.parent = y;
    return y;
  };
  const rotateRight = (x) => {
    const y = x.left;
    x.left = y.right;
    if (y.right !== NIL) y.right.parent = x;
    y.parent = x.parent;
    replaceChild(x.parent, x, y);
    y.right = x;
    x.parent = y;
    return y;
  };
  return {
    NIL,
    t,
    steps,
    push,
    rotateLeft,
    rotateRight,
    model: () => plain(t.root),
  };
}

const colorWord = (n) => (n.nil ? "empty (black)" : `${n.color} ${n.val}`);

// Walks from the root; returns the node (or NIL) while recording each comparison.
function rbWalk(session, value, found = "found") {
  const { NIL, t, push } = session;
  let node = t.root;
  push(
    "searchStart",
    node === NIL ? "The tree is empty." : `Start at the root ${node.val}.`,
    { active: node === NIL ? null : node.id },
  );
  while (node !== NIL) {
    push("searchCompare", `Comparing ${value} with ${colorWord(node)}.`, {
      comparing: [node],
    });
    if (value === node.val) {
      push(found, `Found ${value}; the node is ${node.color}.`, {
        active: node.id,
      });
      return node;
    }
    push(
      "searchMove",
      `${value} is ${value < node.val ? "less" : "greater"} than ${node.val}. Moving ${value < node.val ? "left" : "right"}.`,
      { comparing: [node] },
    );
    node = value < node.val ? node.left : node.right;
  }
  push("notFound", `Reached an empty child; ${value} is not in the tree.`);
  return NIL;
}

export function buildRBSearchSteps(root, value) {
  validateNumbers([value]);
  const session = rbSession(root);
  rbWalk(session, value);
  return session.steps;
}

export function buildRBInsertResult(root, values) {
  validateInsert(root, values);
  const session = rbSession(root);
  const { NIL, t, push, rotateLeft, rotateRight } = session;
  if (t.root === NIL && values.length) push("start", "Initial empty tree.");
  for (const val of values) {
    const z = {
      id: uuidv4(),
      val,
      color: RED,
      left: NIL,
      right: NIL,
      parent: NIL,
    };
    let parent = NIL,
      node = t.root;
    while (node !== NIL) {
      push("compare", `Comparing ${val} with ${colorWord(node)}.`, {
        comparing: [node],
      });
      parent = node;
      const goLeft = val < node.val;
      push(
        "visit",
        `${val} is ${goLeft ? "less than" : "greater than or equal to"} ${node.val}. Moving ${goLeft ? "left" : "right"}.`,
        { comparing: [node] },
      );
      node = goLeft ? node.left : node.right;
    }
    z.parent = parent;
    if (parent === NIL) t.root = z;
    else if (val < parent.val) parent.left = z;
    else parent.right = z;
    push(
      "insert",
      parent === NIL
        ? `Inserted ${val} as the root. New nodes start red.`
        : `Inserted ${val} as a red leaf under ${parent.val}.`,
      { inserted: z.id },
    );
    let cur = z;
    while (cur.parent.color === RED) {
      const p = cur.parent,
        g = p.parent,
        parentLeft = p === g.left;
      const uncle = parentLeft ? g.right : g.left;
      push(
        "fixup",
        `Red-red conflict: ${cur.val} and its parent ${p.val} are both red. The uncle is ${colorWord(uncle)}.`,
        { swapping: [cur, p] },
      );
      if (uncle.color === RED) {
        push(
          "uncleRed",
          `Case 1 (red uncle): recolor parent ${p.val} and uncle ${uncle.val} black, and grandparent ${g.val} red.`,
          { swapping: [p, uncle, g] },
        );
        p.color = BLACK;
        uncle.color = BLACK;
        g.color = RED;
        push(
          "recolor",
          `Recolored. Grandparent ${g.val} is now red, so the check continues from it.`,
          { swapping: [p, uncle, g] },
        );
        cur = g;
        continue;
      }
      if (cur === (parentLeft ? p.right : p.left)) {
        push(
          "triangle",
          `Case 2 (black uncle, triangle): ${cur.val} is an inner child. Rotate ${p.val} ${parentLeft ? "left" : "right"} to straighten the line.`,
          { swapping: [cur, p] },
        );
        cur = p;
        if (parentLeft) rotateLeft(cur);
        else rotateRight(cur);
        push(
          parentLeft ? "rotateLeft" : "rotateRight",
          `Rotated ${parentLeft ? "left" : "right"} around ${cur.val}. The red nodes now form a straight line.`,
          { swapping: [cur, cur.parent] },
        );
      }
      const p2 = cur.parent;
      push(
        "line",
        `Case 3 (black uncle, line): recolor parent ${p2.val} black and grandparent ${g.val} red, then rotate ${g.val} ${parentLeft ? "right" : "left"}.`,
        { swapping: [p2, g] },
      );
      p2.color = BLACK;
      g.color = RED;
      if (parentLeft) rotateRight(g);
      else rotateLeft(g);
      push(
        parentLeft ? "rotateRight" : "rotateLeft",
        `Rotated ${parentLeft ? "right" : "left"} around ${g.val}. Black height is preserved on every path.`,
        { swapping: [p2, g] },
      );
    }
    if (t.root.color === RED) {
      t.root.color = BLACK;
      push(
        "rootBlack",
        `The root ${t.root.val} was red; recolor it black (the root is always black).`,
        { swapping: [t.root] },
      );
    }
    push(
      "complete",
      `Insertion of ${val} complete. Root is black, no red node has a red child, and black heights are equal.`,
      { inserted: z.id },
    );
  }
  return { steps: session.steps, finalModel: session.model() };
}

export function buildRBDeleteResult(root, value) {
  validateNumbers([value]);
  const session = rbSession(root);
  const { NIL, t, push, rotateLeft, rotateRight } = session;
  const z = rbWalk(session, value, "deleteFind");
  if (z === NIL) {
    push("deleteMissing", `Nothing to delete: ${value} is not in the tree.`);
    return { steps: session.steps, finalModel: session.model() };
  }
  const transplant = (u, v) => {
    if (u.parent === NIL) t.root = v;
    else if (u === u.parent.left) u.parent.left = v;
    else u.parent.right = v;
    v.parent = u.parent;
  };
  let y = z,
    originalColor = y.color,
    x;
  if (z.left === NIL) {
    x = z.right;
    push(
      "remove",
      `${value} has no left child. Splice it out and lift its right subtree.`,
      { active: z.id },
    );
    transplant(z, z.right);
  } else if (z.right === NIL) {
    x = z.left;
    push(
      "remove",
      `${value} has no right child. Splice it out and lift its left subtree.`,
      { active: z.id },
    );
    transplant(z, z.left);
  } else {
    y = z.right;
    while (y.left !== NIL) y = y.left;
    originalColor = y.color;
    x = y.right;
    push(
      "successor",
      `${value} has two children. Its in-order successor is ${y.val} (${y.color}); it will take ${value}'s place.`,
      { swapping: [z, y] },
    );
    if (y.parent === z) x.parent = y;
    else {
      transplant(y, y.right);
      y.right = z.right;
      y.right.parent = y;
    }
    transplant(z, y);
    y.left = z.left;
    y.left.parent = y;
    y.color = z.color;
  }
  push(
    "remove",
    originalColor === BLACK
      ? `Removed ${value}. A black node left its path, so that position carries an extra (double) black.`
      : `Removed ${value}. The removed node was red, so no black height changed.`,
    { swapping: x === NIL ? [] : [x] },
  );
  if (originalColor === BLACK) {
    push("needFix", "Repairing the double-black position.", {
      swapping: x === NIL ? [] : [x],
    });
    while (x !== t.root && x.color === BLACK) {
      const left = x === x.parent.left;
      let w = left ? x.parent.right : x.parent.left;
      if (w.color === RED) {
        push(
          "siblingRed",
          `Case 1 (red sibling ${w.val}): recolor sibling black and parent ${x.parent.val} red, then rotate the parent ${left ? "left" : "right"}.`,
          { swapping: [w, x.parent] },
        );
        w.color = BLACK;
        x.parent.color = RED;
        if (left) rotateLeft(x.parent);
        else rotateRight(x.parent);
        w = left ? x.parent.right : x.parent.left;
        push(
          left ? "rotateLeft" : "rotateRight",
          `Rotated. The new sibling ${w.val} is black.`,
          { swapping: [w, x.parent] },
        );
      }
      if (w.left.color === BLACK && w.right.color === BLACK) {
        push(
          "siblingBlack",
          `Case 2 (black sibling ${w.val} with black children): recolor the sibling red and push the extra black up to ${x.parent.val}.`,
          { swapping: [w, x.parent] },
        );
        w.color = RED;
        x = x.parent;
        push(
          "fixDelete",
          `Sibling is red now. Continue from ${x.val} (${x.color}).`,
          { swapping: [x] },
        );
        continue;
      }
      let far = left ? w.right : w.left;
      if (far.color === BLACK) {
        const near = left ? w.left : w.right;
        push(
          "nearRed",
          `Case 3 (sibling's far child black, near child ${near.val} red): recolor near black and sibling red, then rotate the sibling ${left ? "right" : "left"}.`,
          { swapping: [near, w] },
        );
        near.color = BLACK;
        w.color = RED;
        if (left) rotateRight(w);
        else rotateLeft(w);
        w = left ? x.parent.right : x.parent.left;
        far = left ? w.right : w.left;
        push(
          left ? "rotateRight" : "rotateLeft",
          `Rotated. The sibling is now ${w.val} with a red far child.`,
          { swapping: [w, far] },
        );
      }
      push(
        "farRed",
        `Case 4 (red far child ${far.val}): sibling takes the parent's color, parent and far child turn black, then rotate the parent ${left ? "left" : "right"}.`,
        { swapping: [w, x.parent, far] },
      );
      w.color = x.parent.color;
      x.parent.color = BLACK;
      far.color = BLACK;
      const pivot = x.parent;
      if (left) rotateLeft(pivot);
      else rotateRight(pivot);
      push(
        left ? "rotateLeft" : "rotateRight",
        `Rotated around ${pivot.val}. The extra black is absorbed.`,
        { swapping: [w, pivot] },
      );
      x = t.root;
    }
    x.color = BLACK;
    if (x !== NIL)
      push(
        "absorb",
        `Color ${x.val} black to absorb any remaining extra black.`,
        { swapping: [x] },
      );
  }
  push(
    "deleted",
    `Deletion of ${value} complete. Red-black properties hold again.`,
  );
  return { steps: session.steps, finalModel: session.model() };
}
