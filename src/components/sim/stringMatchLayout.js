// Pure helpers for StringMatchView: line splitting, cell states, default demo step.

/** Cell size that fits all `n` cells on one line, between 28 and 36px; wrapping only starts at 28px. */
export const cellSize = (width, n, gap = 6, min = 28, max = 36) =>
  width === null || n < 1
    ? max
    : Math.max(min, Math.min(max, Math.floor((width + gap) / n - gap)));

/** Cells per line for a container `width` px wide (cells never go below 28px). */
export const cellsPerLine = (width, cell = 36, gap = 6) =>
  Math.max(1, Math.floor((width + gap) / (cell + gap)));

/**
 * Split a text of `n` characters into lines of `perLine` cells. Each line gets the
 * pattern cells (indexes `j`, with `col` = column inside the line) whose aligned
 * text index `start + j` falls in that line. The last line also takes cells that
 * hang past the end of the text, so no pattern cell is ever dropped.
 */
export function splitLines(n, m, start, perLine) {
  const size = Math.max(1, perLine),
    count = Math.max(1, Math.ceil(n / size)),
    lines = [];
  for (let k = 0; k < count; k++) {
    const from = k * size,
      to = Math.min(n, from + size),
      last = k === count - 1,
      pattern = [];
    for (let j = 0; j < m; j++) {
      const at = start + j;
      if (at >= from && (last || at < to)) pattern.push({ j, col: at - from });
    }
    lines.push({ from, to, pattern });
  }
  return lines;
}

/** Visual state of one text cell: plain, done, looking, changing (mismatch). */
export function textCellState(state, i) {
  if (state.phase === "lps" || !state.pattern.length) return "plain";
  const [ti] = state.active ?? [];
  if (state.confirmed)
    return i >= state.start && i < state.start + state.length
      ? "done"
      : "plain";
  if (i === ti) return state.mismatch ? "changing" : "looking";
  return i >= state.start && i < state.start + state.matched ? "done" : "plain";
}

/** Visual state of pattern cell j. */
export function patternCellState(state, j) {
  const pj = state.active?.[1];
  if (state.confirmed) return "done";
  if (j === pj && state.active) return state.mismatch ? "changing" : "looking";
  return state.phase !== "lps" && j < state.matched ? "done" : "plain";
}

/** Index of the first compare step with window `start` and text index `at`, else 0. */
export function findDemoStep(steps, start = 7, at = 9) {
  const i = steps.findIndex(
    (s) =>
      s.event === "compare" &&
      s.state?.start === start &&
      s.state?.active?.[0] === at,
  );
  return Math.max(0, i);
}
