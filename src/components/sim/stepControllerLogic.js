export const MULTIPLIERS = [0.5, 1, 2, 4];

export const multiplierToDelay = (multiplier, baseDelay = 600) =>
  Math.round(baseDelay / multiplier);

// Nearest preset, so legacy arbitrary-ms state still lands on a stop.
export function speedToMultiplier(delay, baseDelay = 600) {
  const ratio = baseDelay / delay;
  return MULTIPLIERS.reduce((best, m) =>
    Math.abs(m - ratio) < Math.abs(best - ratio) ? m : best,
  );
}

const KEYS = new Set([" ", "ArrowLeft", "ArrowRight", "Home", "End"]);

export function shouldHandleKey(event) {
  if (!KEYS.has(event.key)) return false;
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const t = event.target;
  if (!t) return true;
  const tag = String(t.tagName ?? "").toUpperCase();
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag) || t.isContentEditable)
    return false;
  // A focused button/link already activates on Space; handling it too would double-toggle.
  if (event.key === " " && (tag === "BUTTON" || tag === "A")) return false;
  return true;
}
