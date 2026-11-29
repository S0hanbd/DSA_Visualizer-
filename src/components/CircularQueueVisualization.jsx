import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  markClass,
  markStyle,
  cornerGlyph,
  changingIcon,
} from "./sim/marks.js";

const ink = { color: "var(--sim-ink)" };

const MAX = 10;
const RADIUS = 140; // Radius for the queue slots
const POINTER_RADIUS = 210; // Radius for the pointers

export default function CircularQueueVisualization({ step }) {
  const containerRef = useRef(null);
  const [canvasScale, setCanvasScale] = useState(1);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setCanvasScale(Math.min(1, entry.contentRect.width / 500)),
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);
  const queueState = step || {
    array: Array(MAX).fill(null),
    front: -1,
    rear: -1,
  };
  const { array: queue, front, rear } = queueState;

  const markers = step?.markers || {};
  const isEnqueuing = markers.enqueuing;
  const isDequeuing = markers.dequeuing;
  const activeIdx = markers.activeIdx ?? -1;

  // Calculate positions for a given index
  const getPosition = (index, radius) => {
    // Start at top (-90 degrees / -PI/2) and go clockwise
    const angle = (index / MAX) * 2 * Math.PI - Math.PI / 2;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    };
  };

  return (
    <div className="flex flex-col items-center w-full py-8">
      <div className="w-full max-w-4xl px-4 flex flex-col items-center">
        {/* The Circular Box */}
        <div
          ref={containerRef}
          className="w-full h-[550px] border rounded-xl p-4 flex justify-center items-center overflow-hidden relative"
          style={{
            borderColor: "var(--sim-rule)",
            background: "var(--sim-paper)",
          }}
        >
          <div
            className="relative w-full h-full flex items-center justify-center"
            style={{ transform: `scale(${canvasScale})` }}
          >
            {/* Draw connecting circular track */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <circle
                cx="50%"
                cy="50%"
                r={RADIUS}
                fill="none"
                strokeWidth="2"
                strokeDasharray="8 8"
                style={{ stroke: "var(--sim-rule)" }}
              />
            </svg>

            {/* Draw all 10 slots */}
            {Array.from({ length: MAX }).map((_, index) => {
              const pos = getPosition(index, RADIUS);
              const item = queue[index];

              const isActive = index === activeIdx;

              // Enqueue ends done, dequeue changes the slot; the pointers are labelled markers.
              const m = {
                done: item !== null && isActive && isEnqueuing,
                changing: item !== null && isActive && isDequeuing,
              };
              const glyph = changingIcon(m) ?? cornerGlyph(m);

              return (
                <div
                  key={`slot-${index}`}
                  className="absolute flex flex-col items-center justify-center z-10"
                  style={{
                    top: "50%",
                    left: "50%",
                    transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
                  }}
                >
                  {/* Empty slot / Background */}
                  <div
                    className={`relative flex items-center justify-center w-14 h-14 rounded-full ${item === null ? "border-2 border-dashed" : markClass(m)}`}
                    style={markStyle(m)}
                  >
                    <AnimatePresence mode="wait">
                      {item !== null && (
                        <motion.div
                          key={`item-${index}-${item}`}
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{
                            opacity: 0,
                            scale: 0.5,
                            transition: { duration: 0.4 },
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 300,
                            damping: 25,
                          }}
                          className="absolute inset-0 flex items-center justify-center rounded-full font-mono text-xl font-black"
                        >
                          {item}
                          {glyph && (
                            <span
                              aria-hidden="true"
                              className="absolute -right-1 -top-1 text-xs"
                            >
                              {glyph}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Index Number */}
                  <div
                    className="absolute -bottom-6 font-mono text-xs font-bold"
                    style={{ color: "var(--sim-ink-muted)" }}
                  >
                    {index}
                  </div>
                </div>
              );
            })}

            {/* Front Pointer */}
            {front !== -1 && (
              <motion.div
                initial={false}
                animate={{
                  x: getPosition(front, POINTER_RADIUS).x,
                  y: getPosition(front, POINTER_RADIUS).y,
                }}
                style={{ top: "50%", left: "50%" }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="absolute flex flex-col items-center z-20 origin-center -ml-6 -mt-6 w-12 h-12"
              >
                <div
                  className="rounded-full border-2 px-2 text-sm font-bold"
                  style={{
                    ...ink,
                    background: "var(--sim-paper)",
                    borderColor: "var(--sim-ink)",
                  }}
                >
                  Front
                </div>
                <div className="mt-1 text-lg font-black" style={ink}>
                  ↓
                </div>
              </motion.div>
            )}

            {/* Rear Pointer */}
            {rear !== -1 && (
              <motion.div
                initial={false}
                animate={{
                  x: getPosition(rear, POINTER_RADIUS).x,
                  y: getPosition(rear, POINTER_RADIUS).y,
                }}
                style={{ top: "50%", left: "50%" }}
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="absolute flex flex-col-reverse items-center z-20 origin-center -ml-6 -mt-6 w-12 h-12"
              >
                <div className="mb-1 text-lg font-black" style={ink}>
                  ↑
                </div>
                <div
                  className="rounded-full border-2 px-2 text-sm font-bold"
                  style={{
                    ...ink,
                    background: "var(--sim-paper)",
                    borderColor: "var(--sim-ink)",
                  }}
                >
                  Rear
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Size Indicator */}
        <div className="text-center mt-6 flex gap-6">
          <span
            className="font-bold text-sm"
            style={{ color: "var(--sim-ink-muted)" }}
          >
            Front index: {front}
          </span>
          <span
            className="font-bold text-sm"
            style={{ color: "var(--sim-ink-muted)" }}
          >
            Rear index: {rear}
          </span>
          <span
            className="border-l pl-6 font-bold text-sm"
            style={{
              color: "var(--sim-ink-muted)",
              borderColor: "var(--sim-rule)",
            }}
          >
            Capacity: {MAX}
          </span>
        </div>
      </div>
    </div>
  );
}
