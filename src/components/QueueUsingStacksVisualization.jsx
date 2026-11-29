import { AnimatePresence, motion } from "framer-motion";
import {
  markClass,
  markStyle,
  cornerGlyph,
  changingIcon,
} from "./sim/marks.js";

function StackDisplay({ items, label, markers = {}, stackId }) {
  // Stacks grow from the bottom, so items are rendered with flex-col-reverse.
  return (
    <div className="flex flex-col items-center">
      <div
        className="flex flex-col-reverse w-24 h-64 border-x-4 border-b-4 rounded-b-xl overflow-visible p-2 gap-1"
        style={{
          borderColor: "var(--sim-ink-muted)",
          background: "var(--sim-grid)",
        }}
      >
        <AnimatePresence>
          {items.map((item, idx) => {
            const isTop = idx === items.length - 1;
            const isPushing = markers[`pushS${stackId}`] === item && isTop;
            const isPopping = markers[`popS${stackId}`] === item && isTop;
            const isDequeued =
              (markers.dequeued === item || markers.popS2 === item) &&
              isTop &&
              stackId === 2;
            // A value added to S1 or dequeued is done; a value moving or popping changes.
            const m = {
              done: (isPushing && stackId === 1) || isDequeued,
              changing: (isPushing && stackId === 2) || isPopping,
            };
            m.changing = m.changing && !m.done;
            const glyph = changingIcon(m) ?? cornerGlyph(m);

            return (
              <motion.div
                key={`${stackId}-${item}-${idx}`}
                layout
                initial={{
                  opacity: 0,
                  y: stackId === 1 ? -50 : -80,
                  x: stackId === 1 ? 0 : -60,
                  scale: 0.8,
                }}
                animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                exit={{
                  opacity: 0,
                  y: isDequeued ? 50 : -80,
                  x: isDequeued ? 0 : 60,
                  scale: 0.8,
                  transition: { duration: 0.3 },
                }}
                className={`relative w-full h-10 flex shrink-0 items-center justify-center rounded-lg font-bold ${markClass(m)}`}
                style={markStyle(m)}
              >
                {item}
                {glyph && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 text-xs"
                  >
                    {glyph}
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <h3
        className="mt-4 font-semibold"
        style={{ color: "var(--sim-ink-muted)" }}
      >
        {label}
      </h3>
    </div>
  );
}

export default function QueueUsingStacksVisualization({ step }) {
  const { stack1 = [], stack2 = [], markers = {} } = step;

  return (
    <div className="flex flex-wrap justify-center gap-4 sm:gap-12 py-8 relative">
      <StackDisplay
        items={stack1}
        label="Stack 1 (input)"
        markers={markers}
        stackId={1}
      />

      <div
        className="flex items-center justify-center text-4xl"
        style={{ color: "var(--sim-ink-muted)" }}
        aria-hidden="true"
      >
        ➔
      </div>

      <StackDisplay
        items={stack2}
        label="Stack 2 (output)"
        markers={markers}
        stackId={2}
      />
    </div>
  );
}
