import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
  markClass,
  markStyle,
  cornerGlyph,
  changingIcon,
} from "./sim/marks.js";

const STACK_MAX = 10;

export default function StackVisualization({ step }) {
  const { array = [], markers = {} } = step;
  const isFull = array.length >= STACK_MAX;

  // Index that was just pushed, shown as done for a moment.
  const [newlyPushedIdx, setNewlyPushedIdx] = useState(null);

  useEffect(() => {
    if (
      markers.operation === "Push" &&
      step.status === "Done" &&
      array.length > 0
    ) {
      const topIdx = array.length - 1;
      setNewlyPushedIdx(topIdx);
      const timer = setTimeout(() => setNewlyPushedIdx(null), 700);
      return () => clearTimeout(timer);
    }
  }, [array.length, markers.operation, step.status]);

  return (
    <div className="flex w-full items-center justify-center p-6">
      <div className="flex items-end gap-6">
        <div className="relative flex flex-col items-center">
          <AnimatePresence>
            {isFull && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-2 flex items-center gap-2 rounded-full border-2 px-4 py-1.5 text-xs font-bold"
                style={{
                  color: "var(--sim-ink)",
                  borderColor: "var(--sim-ink)",
                }}
              >
                <span className="text-base">⚠</span> Stack full ({STACK_MAX}/
                {STACK_MAX})
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="relative flex flex-col-reverse justify-start overflow-hidden rounded-t-lg rounded-b-xl border-2"
            style={{
              width: "14rem",
              height: `${STACK_MAX * 48}px`,
              borderColor: "var(--sim-rule)",
              background: "var(--sim-grid)",
            }}
          >
            {array.length === 0 && (
              <div
                className="absolute inset-0 flex items-center justify-center text-sm font-bold"
                style={{ color: "var(--sim-ink-muted)" }}
              >
                Stack is empty
              </div>
            )}

            {Array.from({ length: STACK_MAX }).map((_, i) => (
              <div
                key={`guide-${i}`}
                className="pointer-events-none absolute w-full border-t"
                style={{
                  bottom: `${i * 48}px`,
                  borderColor: "var(--sim-rule)",
                  opacity: 0.5,
                }}
              />
            ))}

            <AnimatePresence>
              {array.map((val, idx) => {
                const isTop = idx === array.length - 1;
                const isPeeking = markers.peeking && isTop;
                const isPopping = markers.popping && isTop;
                // Peek looks, pop changes, a fresh push is done. The top cell has an ink ring.
                const m = {
                  looking: isPeeking,
                  changing: isPopping,
                  done: newlyPushedIdx === idx && !isPeeking && !isPopping,
                  ring: isTop,
                };
                const glyph = changingIcon(m) ?? cornerGlyph(m);

                return (
                  <motion.div
                    key={`item-${val}-${idx}`}
                    initial={{ y: -420, opacity: 0, scale: 0.85 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{
                      y: -420,
                      opacity: 0,
                      scale: 0.7,
                      transition: { duration: 0.3 },
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 28 }}
                    className={`relative flex w-full flex-shrink-0 items-center justify-center text-base font-bold ${markClass(m)}`}
                    style={{
                      ...markStyle(m),
                      height: "48px",
                      outlineOffset: "-4px",
                    }}
                  >
                    <span>{val}</span>
                    {glyph && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2 text-sm"
                      >
                        {glyph}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Top marker floats beside the stack at the height of the top cell. */}
        <div
          className="relative flex flex-col-reverse"
          style={{ height: `${STACK_MAX * 48}px` }}
        >
          <AnimatePresence>
            {array.length > 0 && (
              <motion.div
                animate={{ bottom: `${(array.length - 1) * 48 + 12}px` }}
                transition={{ type: "spring", stiffness: 300, damping: 28 }}
                className="absolute flex items-center gap-1.5"
                style={{ bottom: `${(array.length - 1) * 48 + 12}px` }}
              >
                <span
                  className="whitespace-nowrap text-xs font-bold"
                  style={{ color: "var(--sim-ink)" }}
                >
                  ← top
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className="absolute -bottom-8 right-0 text-xs font-bold tabular-nums"
            style={{ color: "var(--sim-ink-muted)" }}
          >
            {array.length}/{STACK_MAX}
          </div>
        </div>
      </div>
    </div>
  );
}
