import { cellMarks, markClass, markStyle } from "./marks.js";

const chip = (m, fraction) =>
  m.crossed
    ? "✕ rejected"
    : fraction > 0 && fraction < 1
      ? `${Math.round(fraction * 100)}% taken`
      : m.done || fraction === 1
        ? "✓ chosen"
        : "";

/** Item list with state chips, plus a capacity bar or a slot timeline. */
export default function ItemsView({ items, marks, capacity, slots }) {
  const chosen = items.filter((it) => it.fraction > 0);
  return (
    <div
      className="space-y-3 rounded-xl p-4 text-sm tabular-nums"
      style={{
        background: "var(--sim-grid)",
        color: "var(--sim-ink)",
        fontFamily: "var(--sim-font-ui)",
      }}
    >
      <ul className="space-y-1">
        {items.map((it) => {
          const m = cellMarks(marks, it.id),
            label = chip(m, it.fraction);
          return (
            <li
              key={it.id}
              className={`flex flex-wrap items-center gap-x-4 rounded px-3 py-1 ${markClass(m)}`}
              style={markStyle(m)}
            >
              <b className="min-w-12">{it.label ?? it.id}</b>
              {it.fields.map((f) => (
                <span key={f.name}>
                  <span style={{ color: "var(--sim-ink-muted)" }}>
                    {f.name}{" "}
                  </span>
                  {f.value}
                </span>
              ))}
              {label && <span className="ml-auto font-bold">{label}</span>}
            </li>
          );
        })}
      </ul>
      {capacity && (
        <div>
          <div
            role="img"
            aria-label={`Capacity used ${capacity.used} of ${capacity.total} ${capacity.unit ?? ""}`}
            className="flex h-4 gap-0.5 overflow-hidden rounded border"
            style={{ borderColor: "var(--sim-rule)" }}
          >
            {chosen.map((it) => {
              const w = it.fields.find((f) => f.name === "weight")?.value ?? 0;
              return (
                <span
                  key={it.id}
                  style={{
                    width: `${((w * it.fraction) / capacity.total) * 100}%`,
                    background: cellMarks(marks, it.id).changing
                      ? "var(--sim-changing)"
                      : "var(--sim-done)",
                    transition: "width var(--sim-step-duration) ease",
                  }}
                />
              );
            })}
          </div>
          <p className="mt-1 text-xs">
            {capacity.used} / {capacity.total} {capacity.unit}
          </p>
        </div>
      )}
      {slots && (
        <ol className="flex gap-1">
          {slots.map((s) => {
            const m = cellMarks(marks, s.key ?? s.itemId ?? "");
            return (
              <li
                key={s.index}
                className={`flex h-9 min-w-9 flex-1 flex-col items-center justify-center rounded text-xs ${markClass(m)}`}
                style={markStyle(m)}
              >
                <span style={{ color: "var(--sim-ink-muted)" }}>{s.index}</span>
                <b>{s.itemId ?? "–"}</b>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
