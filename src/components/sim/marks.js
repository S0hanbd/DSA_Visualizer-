const KEYS = ["looking", "changing", "done", "ring", "crossed", "dimmed"];
const COLORS = ["looking", "changing", "done"];

/** Which marks apply to one cell. `marks` maps mark name -> list of keys ("r,c", index or id). */
export function cellMarks(marks, key) {
  const k = String(key);
  const has = (name) => (marks?.[name] ?? []).some((x) => String(x) === k);
  const out = { dep: has("deps") };
  for (const name of KEYS) out[name] = has(name);
  return out;
}

const firstColor = (m) => COLORS.find((c) => m[c]);

/** Static classes: every marked cell gets a 2px border, dashed for dependencies. */
export function markClass(m) {
  const c = firstColor(m);
  return c || m.ring || m.dep
    ? `border-2 ${m.dep && !c ? "border-dashed" : "border-solid"}`
    : "border";
}

/** Inline style from tokens only. Text stays in --sim-ink. */
export function markStyle(m) {
  const c = firstColor(m);
  const style = {
    color: "var(--sim-ink)",
    borderColor: c
      ? `var(--sim-${c})`
      : m.dep
        ? "var(--sim-ink-muted)"
        : "var(--sim-rule)",
    background: c ? `var(--sim-${c}-tint)` : "transparent",
    transition: "all var(--sim-step-duration) ease",
  };
  if (m.ring) {
    style.outline = "2px solid var(--sim-ink)";
    style.outlineOffset = "1px";
  }
  if (m.dimmed) style.opacity = "var(--sim-dimmed-opacity)";
  return style;
}

/** Corner glyph: ✕ for crossed, ✓ for done (or null). */
export const cornerGlyph = (m) => (m.crossed ? "✕" : m.done ? "✓" : null);

/** Icon for a changing cell: explicit `icon` wins, else the view's default. */
export const changingIcon = (m, icon = "⇄") => (m.changing ? icon : null);
