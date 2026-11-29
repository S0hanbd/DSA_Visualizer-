import { useEffect, useRef } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  StepForward,
} from "lucide-react";
import {
  MULTIPLIERS,
  multiplierToDelay,
  shouldHandleKey,
  speedToMultiplier,
} from "./stepControllerLogic.js";

export default function StepController({
  isPlaying,
  speed,
  setSpeed,
  currentStep,
  totalSteps,
  onPrevious,
  onPlay,
  onPause,
  onNext,
  onReset,
  onEnd,
  onRandom,
  randomLabel = "Random Array",
  disabled = false,
  children,
  status,
  resetLabel = "Reset",
  variant = "default",
  onReplay,
  baseDelay = variant === "linked" ? 1600 : 600,
}) {
  const atStart = currentStep <= 0;
  const atEnd = totalSteps > 0 && currentStep >= totalSteps - 1;
  // A single idle step has nothing to replay, so it keeps a (disabled) Play.
  const canReplay = Boolean(onReplay) && totalSteps > 1;
  const multiplier = speedToMultiplier(speed, baseDelay);
  const buttonClass = "soft-button min-h-11 px-4";

  // Latest props for the document listener, which is attached once per mount.
  const live = useRef({});
  live.current = {
    isPlaying,
    atStart,
    atEnd,
    disabled,
    onPrevious,
    onPlay,
    onPause,
    onNext,
    onReset,
    onEnd,
    onReplay,
  };

  useEffect(() => {
    function onKey(event) {
      const c = live.current;
      if (c.disabled || !shouldHandleKey(event)) return;
      event.preventDefault();
      if (event.key === " ") {
        if (c.isPlaying) c.onPause();
        else if (c.atEnd) c.onReplay?.();
        else c.onPlay();
      } else if (event.key === "ArrowLeft") {
        if (!c.atStart) c.onPrevious();
      } else if (event.key === "ArrowRight") {
        if (!c.atEnd) c.onNext();
      } else if (event.key === "End") {
        if (!c.atEnd) c.onEnd?.();
      } else c.onReset();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section
      className={`neo-panel flex flex-col gap-4 p-4 sm:p-5 ${variant === "learning" ? "learning-playback" : variant === "linked" ? "list-playback" : ""}`}
      aria-label="Playback controls"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          onClick={onPrevious}
          disabled={disabled || atStart}
          aria-label="Previous step"
        >
          <SkipBack size={17} aria-hidden="true" />
          Previous
        </button>
        <button
          type="button"
          className="primary-button min-h-11 px-5 font-bold"
          onClick={isPlaying ? onPause : atEnd && canReplay ? onReplay : onPlay}
          disabled={disabled || (!isPlaying && atEnd && !canReplay)}
        >
          {isPlaying ? (
            <Pause size={17} aria-hidden="true" />
          ) : (
            <Play size={17} aria-hidden="true" />
          )}
          {isPlaying ? "Pause" : atEnd && canReplay ? "Replay" : "Play"}
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={onNext}
          disabled={disabled || atEnd}
          aria-label="Next step"
        >
          <SkipForward size={17} aria-hidden="true" />
          Next
        </button>
        {onEnd && (
          <button
            type="button"
            className={buttonClass}
            onClick={onEnd}
            disabled={disabled || atEnd}
            aria-label="Last step"
          >
            <StepForward size={17} aria-hidden="true" />
            Last
          </button>
        )}
        <button
          type="button"
          className={buttonClass}
          onClick={onReset}
          disabled={disabled}
          aria-label={
            variant === "linked" ? "Restart playback" : "Reset playback"
          }
        >
          <RotateCcw size={17} aria-hidden="true" />
          {resetLabel}
        </button>
        {onRandom && (
          <button
            type="button"
            className={buttonClass}
            onClick={onRandom}
            disabled={disabled}
          >
            <Shuffle size={17} aria-hidden="true" />
            {randomLabel}
          </button>
        )}
        {children}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
          <span>Speed</span>
          <input
            aria-label="Playback speed"
            type="range"
            min={0}
            max={3}
            step={1}
            value={MULTIPLIERS.indexOf(multiplier)}
            aria-valuetext={`${multiplier} times speed`}
            onChange={(event) =>
              setSpeed(
                multiplierToDelay(
                  MULTIPLIERS[Number(event.target.value)],
                  baseDelay,
                ),
              )
            }
            className="min-w-20 flex-1 accent-blue-600 dark:accent-cyan-400"
          />
          <span className="min-w-14 text-right tabular-nums">
            {multiplier}×
          </span>
        </label>
        <p
          className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-right"
          role={variant === "default" ? "status" : undefined}
        >
          {status ? `${status} · ` : ""}Step {totalSteps ? currentStep + 1 : 0}{" "}
          of {totalSteps}
          <span
            className="ml-2 font-normal"
            style={{ color: "var(--sim-ink-muted)" }}
          >
            Space to play, ← → to step
          </span>
        </p>
      </div>
    </section>
  );
}
