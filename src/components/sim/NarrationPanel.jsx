export default function NarrationPanel({ narration, label, isPlaying }) {
  return (
    <div
      className="min-h-20 rounded-lg px-4 py-3"
      style={{
        background: "var(--sim-looking-tint)",
        color: "var(--sim-ink)",
        fontFamily: "var(--sim-font-ui)",
      }}
      aria-live={isPlaying ? "off" : "polite"}
      aria-atomic="true"
    >
      {label && (
        <span
          className="mb-0.5 block text-xs font-bold"
          style={{ color: "var(--sim-looking)" }}
        >
          {label}
        </span>
      )}
      <p className="m-0 text-[15px] leading-relaxed">{narration}</p>
    </div>
  );
}
