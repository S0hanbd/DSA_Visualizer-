import { sourceEvent } from "../data/educationalCode.js";

export const STEP_TYPES = [
  "compare",
  "swap",
  "write",
  "place",
  "remove",
  "backtrack",
  "fill",
  "match",
  "mismatch",
  "choose",
  "reject",
  "visit",
  "done",
  "info",
];
export const MARK_KEYS = [
  "looking",
  "changing",
  "done",
  "ring",
  "deps",
  "crossed",
  "dimmed",
];

// Raw marker field -> mark key, shared by all families (unknown fields are ignored).
const MARK_FIELDS = {
  looking: ["comparing", "checking", "active", "activeNode", "current"],
  changing: ["swapping", "inserted", "changed", "newNode"],
  done: ["sorted", "visited", "path", "found"],
  ring: ["target", "pivot"],
  deps: ["deps", "dependencies"],
  crossed: ["attacking", "removing", "rejected"],
  dimmed: ["dimmed", "eliminated"],
};

// First match wins, so "mismatch" must precede "match".
const TYPE_RULES = [
  [/mismatch/, "mismatch"],
  [/match/, "match"],
  [/compar|check/, "compare"],
  [/swap/, "swap"],
  [/backtrack|undo/, "backtrack"],
  [/reject|conflict|invalid|skip/, "reject"],
  [/remove|pop|dequeue|delete/, "remove"],
  [/place|assign|insert|enqueue|push/, "place"],
  [/fill/, "fill"],
  [/choose|select|pick/, "choose"],
  [/visit|follow|traverse/, "visit"],
  [/write|set|update|copy/, "write"],
  [/complete|done|sorted|solution/, "done"],
];

const flat = (v) =>
  v == null || typeof v === "boolean"
    ? []
    : Array.isArray(v) || v instanceof Set
      ? [...v].flatMap(flat)
      : typeof v === "object"
        ? []
        : [v];

// slug drives the per-algorithm anchor rules in sourceEvent; family alone only covers steps that carry an event.
export function toStep(raw, family, slug) {
  const r = raw && typeof raw === "object" ? raw : {};
  let anchor = null;
  try {
    anchor = sourceEvent({ explanation: "", ...r }, slug ?? family) ?? null;
  } catch {
    // Unknown shapes simply get no anchor.
  }
  const key = String(anchor ?? r.status ?? "").toLowerCase();
  const src = {
    ...r,
    ...(r.markers && typeof r.markers === "object" ? r.markers : {}),
  };
  const marks = Object.fromEntries(
    MARK_KEYS.map((k) => [
      k,
      [...new Set(MARK_FIELDS[k].flatMap((f) => flat(src[f])))],
    ]),
  );
  const state =
    family === "advanced" ? r.state : family === "graph" ? r.markers : r;
  return {
    type: TYPE_RULES.find(([re]) => re.test(key))?.[1] ?? "info",
    narration: String(r.explanation || r.status || "Step"),
    anchor,
    state: state && typeof state === "object" ? state : {},
    marks,
    metrics: r.metrics && typeof r.metrics === "object" ? r.metrics : {},
    raw,
  };
}

export const toSteps = (rawSteps, family, slug) =>
  (rawSteps ?? []).map((s) => toStep(s, family, slug));
