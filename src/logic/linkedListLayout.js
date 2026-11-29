const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const line = (from, to) => [from, from, to, to];

export function listLayoutMetrics(availableWidth, nodeWidth) {
  const canvasWidth = Math.max(nodeWidth + 64, availableWidth);
  const gutter = Math.min(48, (canvasWidth - nodeWidth) / 2);
  const spacing = nodeWidth + 64;
  const columns = Math.max(
    1,
    Math.floor((canvasWidth - 2 * gutter + 64) / spacing),
  );
  return { canvasWidth, nodeWidth, gutter, spacing, columns };
}

/** Wrap traversal slots, including the temporary allocation lane, inside the viewport. */
export function projectListPosition(layout, metrics) {
  const row = Math.floor(Math.floor(layout.slot) / metrics.columns);
  const column = layout.slot - row * metrics.columns;
  return {
    x: clamp(
      metrics.gutter + column * metrics.spacing,
      metrics.gutter,
      metrics.canvasWidth - metrics.gutter - metrics.nodeWidth,
    ),
    y: 144 + row * 280 + layout.lane * 108,
  };
}

function geometry(segments, label = null) {
  return { segments, start: segments[0][0], end: segments.at(-1)[3], label };
}

export function referenceGeometry(
  from,
  to,
  field,
  width,
  { canvasWidth, returnEdge = false, returnY } = {},
) {
  const prev = field === "prev";
  const start = { x: from.x + (prev ? 24 : width - 24), y: from.y + 49 };
  const bound = (x) => clamp(x, 10, canvasWidth - 10);
  if (!to) {
    const end = {
      x: clamp(start.x + (prev ? -50 : 50), 38, canvasWidth - 38),
      y: start.y + (prev ? 30 : 0),
    };
    return geometry([
      [start, { x: end.x, y: start.y }, { x: end.x, y: end.y }, end],
    ]);
  }
  if (returnEdge) {
    const end = { x: to.x + 38, y: to.y + 76 };
    const bottom = returnY ?? Math.max(from.y, to.y) + 172;
    const right = { x: canvasWidth - 14, y: start.y + 16 };
    const bottomRight = { x: right.x, y: bottom },
      bottomLeft = { x: 14, y: bottom };
    const headLane = { x: 14, y: end.y + 32 };
    return geometry(
      [
        [start, { x: right.x, y: start.y }, { x: right.x, y: start.y }, right],
        line(right, bottomRight),
        line(bottomRight, bottomLeft),
        line(bottomLeft, headLane),
        [headLane, { x: 14, y: end.y + 10 }, { x: end.x, y: end.y + 32 }, end],
      ],
      { x: canvasWidth / 2, y: bottom + 22 },
    );
  }
  const end = { x: to.x + (prev ? width : 0), y: to.y + (prev ? 65 : 26) };
  const direction = prev ? -1 : 1;
  const wraps = Math.abs(to.y - from.y) > 160;
  const middle = (start.y + end.y) / 2 + (prev ? 14 : -14);
  return geometry([
    [
      start,
      { x: bound(start.x + direction * 62), y: wraps ? middle : start.y },
      { x: bound(end.x - direction * 42), y: wraps ? middle : end.y },
      end,
    ],
  ]);
}

export const referencePath = ({ segments }) =>
  `M ${segments[0][0].x} ${segments[0][0].y} ` +
  segments
    .map(
      (p) => `C ${p[1].x} ${p[1].y}, ${p[2].x} ${p[2].y}, ${p[3].x} ${p[3].y}`,
    )
    .join(" ");

export function pointOnReference({ segments }, t) {
  const lengths = segments.map(
    (p) => distance(p[0], p[1]) + distance(p[1], p[2]) + distance(p[2], p[3]),
  );
  let travel = t * lengths.reduce((sum, n) => sum + n, 0),
    index = 0;
  while (index < segments.length - 1 && travel > lengths[index])
    travel -= lengths[index++];
  const u = lengths[index] ? clamp(travel / lengths[index], 0, 1) : t,
    r = 1 - u,
    p = segments[index];
  return {
    x:
      r ** 3 * p[0].x +
      3 * r * r * u * p[1].x +
      3 * r * u * u * p[2].x +
      u ** 3 * p[3].x,
    y:
      r ** 3 * p[0].y +
      3 * r * r * u * p[1].y +
      3 * r * u * u * p[2].y +
      u ** 3 * p[3].y,
  };
}

export const STACK_PITCH = 120;

/** Stack mode: one centred column. `shift` reserves the allocation row above the top while a push is pending. */
export function stackPosition(layout, metrics, shift = 0) {
  return {
    x: (metrics.canvasWidth - metrics.nodeWidth) / 2,
    y: 84 + shift + (layout.slot + layout.lane) * STACK_PITCH,
  };
}

/** Straight NEXT arrow from a node's port down to the next node's top edge, or to NULL. */
export function stackReferenceGeometry(from, to, width) {
  const start = { x: from.x + width - 24, y: from.y + 49 };
  const end = to
    ? { x: to.x + width - 24, y: to.y }
    : { x: start.x, y: from.y + 76 + 34 };
  return geometry([line(start, end)]);
}
