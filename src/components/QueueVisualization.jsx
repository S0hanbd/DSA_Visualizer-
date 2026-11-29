import { motion, AnimatePresence } from "framer-motion";
import {
  markClass,
  markStyle,
  cornerGlyph,
  changingIcon,
} from "./sim/marks.js";

const ink = { color: "var(--sim-ink)" };
const muted = { color: "var(--sim-ink-muted)" };

export default function QueueVisualization({ step }) {
  const queueState = step || {
    array: Array(10).fill(null),
    front: -1,
    rear: -1,
  };
  const { array: queue, front, rear } = queueState;

  const markers = step?.markers || {};
  const isEnqueuing = markers.enqueuing;
  const isDequeuing = markers.dequeuing;

  const isEmpty = front === -1 || front > rear;

  return (
    <div className="flex flex-col items-center w-full py-8">
      <div className="w-full max-w-4xl px-4 flex flex-col items-center">
        <div className="flex justify-between w-full px-2 mb-2">
          <span
            className="font-bold text-sm flex items-center gap-1"
            style={ink}
          >
            <span className="text-lg">→</span> Front
          </span>
          <span
            className="font-bold text-sm flex items-center gap-1"
            style={ink}
          >
            Rear <span className="text-lg">→</span>
          </span>
        </div>

        <div
          className="w-full min-h-[160px] border rounded-xl p-4 flex flex-col justify-center items-start overflow-auto custom-scrollbar relative"
          style={{
            borderColor: "var(--sim-rule)",
            background: "var(--sim-paper)",
          }}
        >
          <div className="flex gap-4 min-w-max items-center px-8 pt-6">
            {queue.map((item, index) => {
              const isFront = index === front;
              const isRear = index === rear;
              // Enqueue ends done, dequeue changes the front; pointers are labelled markers.
              const m = {
                done: isEnqueuing && isRear,
                changing: isDequeuing && isFront,
              };
              const glyph = changingIcon(m) ?? cornerGlyph(m);

              return (
                <div
                  key={index}
                  className="flex flex-col items-center relative shrink-0 w-16"
                >
                  {isFront && (
                    <motion.div
                      layoutId="frontPointer"
                      className="absolute -top-6 flex flex-col items-center font-bold text-xs"
                      style={ink}
                    >
                      <span>Front ↓</span>
                    </motion.div>
                  )}

                  <div className="w-16 h-16 flex items-center justify-center relative">
                    <AnimatePresence>
                      {item !== null && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.5, x: 50 }}
                          animate={{ opacity: 1, scale: 1, x: 0 }}
                          exit={{
                            opacity: 0,
                            scale: 0.5,
                            x: -150,
                            transition: { duration: 0.6, ease: "easeOut" },
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 300,
                            damping: 25,
                          }}
                          className={`absolute inset-0 flex items-center justify-center rounded-xl font-mono text-xl font-bold ${markClass(m)}`}
                          style={markStyle(m)}
                        >
                          {item}
                          {glyph && (
                            <span
                              aria-hidden="true"
                              className="absolute right-1 top-0 text-xs"
                            >
                              {glyph}
                            </span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <span className="font-mono text-xs mt-2" style={muted}>
                    {index}
                  </span>

                  {isRear && (
                    <motion.div
                      layoutId="rearPointer"
                      className="absolute -bottom-6 flex flex-col items-center font-bold text-xs"
                      style={ink}
                    >
                      <span>↑ Rear</span>
                    </motion.div>
                  )}
                </div>
              );
            })}

            {isEmpty && (
              <div
                className="absolute inset-0 flex items-center justify-center font-medium italic pointer-events-none"
                style={muted}
              >
                Queue is empty
              </div>
            )}
          </div>
        </div>

        <div className="text-center mt-6 flex gap-6">
          <span className="font-bold text-sm" style={muted}>
            Front index: {front}
          </span>
          <span className="font-bold text-sm" style={muted}>
            Rear index: {rear}
          </span>
        </div>
      </div>
    </div>
  );
}
