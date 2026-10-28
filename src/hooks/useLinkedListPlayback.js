import { useEffect, useReducer, useRef, useState } from "react";
import {
  canMutate,
  createPlaybackState,
  playbackReducer,
} from "../logic/playback.js";
import { initialListStep } from "../logic/linkedListTrace.js";

export const LIST_STEP_MS = 1600;
export const LIST_MOTION_MS = 400;

/** One clock drives both diagram travel and reading time, so Pause freezes both. */
export default function useLinkedListPlayback(initialModel) {
  const [state, dispatch] = useReducer(playbackReducer, null, () =>
    createPlaybackState(initialModel, initialListStep(initialModel)),
  );
  const [speed, updateSpeed] = useState(() => {
    try {
      const saved = Number(sessionStorage.getItem("linked-list-speed"));
      return [3200, 1600, 800, 400].includes(saved) ? saved : 1600;
    } catch {
      return 1600;
    }
  });
  const clock = useRef({ key: "ready", elapsed: LIST_MOTION_MS });
  const [frame, setFrame] = useState({ key: "ready", progress: 1 });
  const step = state.steps[state.index];
  useEffect(() => {
    if (clock.current.key !== step.id) {
      clock.current = {
        key: step.id,
        elapsed: state.playing ? 0 : LIST_MOTION_MS,
      };
      setFrame({ key: step.id, progress: state.playing ? 0 : 1 });
    }
    if (!state.playing) return;
    let request,
      last = performance.now();
    const tick = (now) => {
      clock.current.elapsed +=
        Math.min(now - last, 100) * (LIST_STEP_MS / speed);
      last = now;
      setFrame({
        key: step.id,
        progress: Math.min(1, clock.current.elapsed / LIST_MOTION_MS),
      });
      if (clock.current.elapsed >= LIST_STEP_MS) {
        dispatch({ type: "tick" });
        return;
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [step.id, state.playing, speed]);
  const select = (index) => {
    const next = Math.max(0, Math.min(state.steps.length - 1, index));
    clock.current = { key: state.steps[next].id, elapsed: LIST_MOTION_MS };
    setFrame({ key: state.steps[next].id, progress: 1 });
    dispatch({ type: "select", index: next });
  };
  return {
    ...state,
    step,
    canMutate: canMutate(state),
    speed,
    progress: frame.key === step.id ? frame.progress : state.playing ? 0 : 1,
    previousStep: state.steps[Math.max(0, state.index - 1)],
    select,
    setSpeed: (value) => {
      updateSpeed(value);
      try {
        sessionStorage.setItem("linked-list-speed", String(value));
      } catch {
        /* Storage is optional. */
      }
    },
    begin: (trace) =>
      dispatch({
        type: "begin",
        steps: trace.steps,
        model: trace.model,
        label: trace.summary,
        autoplay: true,
      }),
    play: () => dispatch({ type: "play" }),
    pause: () => dispatch({ type: "pause" }),
    restart: () => select(0),
    replay: () => {
      clock.current = { key: state.steps[0].id, elapsed: 0 };
      setFrame({ key: state.steps[0].id, progress: 0 });
      dispatch({ type: "reset" });
      dispatch({ type: "play" });
    },
    finish: () => select(state.steps.length - 1),
    cancel: () =>
      dispatch({ type: "cancel", step: initialListStep(state.committed) }),
    replace: (model) =>
      dispatch({ type: "replace", model, step: initialListStep(model) }),
  };
}
