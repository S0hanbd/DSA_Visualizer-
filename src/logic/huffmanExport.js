import { canvasSize, layoutForest, symbolName } from "./huffmanSimulation.js";

export const FRAME = { width: 1920, height: 1080 };
// A step holds as long as the page's default speed; nodes glide for the first part.
export const STEP_MS = 1100;
const MOVE_MS = 600;

/** Which step a video time shows, and how far its nodes have moved (0 to 1). */
export function frameAt(ms, count) {
  const slot = Math.floor(ms / STEP_MS);
  const index = Math.min(count - 1, slot);
  const x = slot === index ? Math.min(1, (ms - index * STEP_MS) / MOVE_MS) : 1;
  return { index, t: 0.5 - Math.cos(Math.PI * x) / 2 };
}

const VIDEO_TYPES = {
  webm: ["video/webm;codecs=vp9", "video/webm"],
  mp4: ["video/mp4;codecs=avc1", "video/mp4"],
};

/** The recorder type this browser can make for a video format, or undefined. */
export const videoType = (format) =>
  VIDEO_TYPES[format].find((type) =>
    globalThis.MediaRecorder?.isTypeSupported(type),
  );

/** The page's simulation colours, so the file matches the theme on screen. */
export function themeColors(element) {
  const style = getComputedStyle(element);
  const read = (name) => style.getPropertyValue(`--sim-${name}`).trim();
  return {
    paper: read("paper"),
    ink: read("ink"),
    muted: read("ink-muted"),
    rule: read("rule"),
    looking: read("looking"),
    changing: read("changing"),
    done: read("done"),
    font: read("font-code") || "monospace",
  };
}

function wrap(ctx, words, max) {
  const lines = [""];
  for (const word of words.split(" ")) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && ctx.measureText(next).width > max) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

/** Draws one frame the way HuffmanTree draws the page, t of the way from the previous step. */
export function drawFrame(ctx, { steps, nodes, items, root }, index, t, c) {
  const step = steps[index];
  const { width, height } = canvasSize(nodes, root, items.length);
  const now = layoutForest(nodes, step.forest, width);
  const before =
    index > 0 ? layoutForest(nodes, steps[index - 1].forest, width) : now;
  const at = (id) => {
    const a = before[id] ?? now[id];
    const b = now[id];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      alpha: before[id] ? 1 : t,
    };
  };
  const onPath = new Set(step.path);

  ctx.globalAlpha = 1;
  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, FRAME.width, FRAME.height);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = c.ink;
  ctx.font = `700 44px ${c.font}`;
  ctx.fillText("Huffman Coding", 80, 90);
  ctx.fillStyle = c.looking;
  ctx.font = `700 30px ${c.font}`;
  ctx.fillText(step.status ?? "", 80, 145);
  ctx.fillStyle = c.muted;
  ctx.font = `26px ${c.font}`;
  wrap(ctx, step.explanation ?? "", 1760)
    .slice(0, 3)
    .forEach((line, i) => ctx.fillText(line, 80, 195 + i * 36));
  ctx.textAlign = "right";
  ctx.fillText(`Step ${index + 1} / ${steps.length}`, 1840, 1050);

  const box = { x: 80, y: 310, w: 1760, h: 700 };
  const scale = Math.min(box.w / width, box.h / height, 3);
  ctx.save();
  ctx.translate(
    box.x + (box.w - width * scale) / 2,
    box.y + (box.h - height * scale) / 2,
  );
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const ids = Object.keys(now);

  for (const id of ids) {
    if (!nodes[id].left) continue;
    [nodes[id].left, nodes[id].right].forEach((child, side) => {
      const from = at(id);
      const to = at(child);
      const active = onPath.has(id) && onPath.has(child);
      ctx.globalAlpha = Math.min(from.alpha, to.alpha);
      ctx.strokeStyle = active ? c.looking : c.muted;
      ctx.lineWidth = active ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      if (!step.labelled) return;
      const mx = (from.x + to.x) / 2;
      const my = (from.y + to.y) / 2;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fillStyle = c.paper;
      ctx.fill();
      ctx.strokeStyle = active ? c.looking : c.rule;
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.font = `700 12px ${c.font}`;
      ctx.fillText(side, mx, my);
    });
  }

  const tints = {
    picked: [c.changing, 0.22],
    fresh: [c.done, 0.22],
    path: [c.looking, 0.2],
  };
  for (const id of ids) {
    const node = nodes[id];
    const { x, y, alpha } = at(id);
    const state = step.picked.includes(id)
      ? "picked"
      : step.fresh === id
        ? "fresh"
        : onPath.has(id)
          ? "path"
          : undefined;
    const [color, mix] = tints[state] ?? [c.muted, 0];
    ctx.beginPath();
    if (node.left) ctx.arc(x, y, 19, 0, Math.PI * 2);
    else ctx.roundRect(x - 21, y - 21, 42, 42, 7);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = c.paper;
    ctx.fill();
    // Tint over paper, like the page's color-mix.
    ctx.globalAlpha = alpha * mix;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = state ? 3 : 1.5;
    ctx.stroke();

    const weight = step.counts?.[id] ?? node.weight;
    ctx.fillStyle = c.ink;
    if (!node.left) {
      ctx.font = `700 ${node.symbol === " " ? 11 : 16}px ${c.font}`;
      ctx.fillText(symbolName(node.symbol), x, y - 7);
    }
    ctx.font = `13px ${c.font}`;
    ctx.fillText(weight, x, node.left || !node.symbol ? y : y + 10);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The step at `index` as a PNG, or the whole run as a video recorded in real time. */
export async function exportHuffman(trace, { format, index, colors, onProgress }) {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.width;
  canvas.height = FRAME.height;
  const ctx = canvas.getContext("2d");

  if (format === "png") {
    drawFrame(ctx, trace, index, 1, colors);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  const mimeType = videoType(format);
  if (!mimeType)
    throw new Error(`This browser can't record ${format.toUpperCase()} video.`);
  const count = trace.steps.length;
  const total = count * STEP_MS;
  drawFrame(ctx, trace, 0, 1, colors);
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
  });
  const chunks = [];
  recorder.ondataavailable = (event) => chunks.push(event.data);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));
  recorder.start();

  // shortcut: records in real time (1.1 s per step) and stalls while the tab is hidden; move to WebCodecs if runs get long.
  const start = performance.now();
  await new Promise((resolve) => {
    const tick = () => {
      const ms = performance.now() - start;
      const frame = frameAt(ms, count);
      drawFrame(ctx, trace, frame.index, frame.t, colors);
      onProgress?.(Math.min(1, ms / total));
      if (ms >= total) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  recorder.stop();
  await stopped;
  stream.getTracks().forEach((track) => track.stop());
  return new Blob(chunks, { type: mimeType.split(";")[0] });
}
