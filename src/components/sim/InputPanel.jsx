const field =
  "w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800";

function Table({ f, rows, set }) {
  const update = (i, key, v) =>
    set(rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            {f.columns.map((c) => (
              <th key={c.key} scope="col" className="p-1 font-bold">
                {c.label}
              </th>
            ))}
            <td />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {f.columns.map((c) => (
                <td key={c.key} className="p-1">
                  <input
                    aria-label={`${f.label} row ${i + 1}: ${c.label}`}
                    className={field}
                    inputMode={c.kind === "number" ? "decimal" : undefined}
                    value={row[c.key]}
                    onChange={(e) => update(i, c.key, e.target.value)}
                  />
                </td>
              ))}
              <td className="p-1">
                <button
                  type="button"
                  className="soft-button"
                  aria-label={`Remove ${f.label.toLowerCase()} row ${i + 1}`}
                  onClick={() => set(rows.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="soft-button mt-2"
        disabled={rows.length >= f.max}
        onClick={() =>
          set([...rows, Object.fromEntries(f.columns.map((c) => [c.key, ""]))])
        }
      >
        Add row
      </button>
    </div>
  );
}

export default function InputPanel({
  schema,
  value,
  onChange,
  onRun,
  onLoadExample,
  error,
}) {
  return (
    <section className="neo-panel space-y-4 p-5" aria-label="Simulation input">
      <div className="grid gap-4 md:grid-cols-2">
        {schema.fields.map((f) =>
          f.kind === "table" ? (
            <fieldset key={f.key} className="md:col-span-2">
              <legend className="font-bold">{f.label}</legend>
              <Table
                f={f}
                rows={value[f.key]}
                set={(rows) => onChange({ ...value, [f.key]: rows })}
              />
            </fieldset>
          ) : (
            <label key={f.key} className="block font-bold">
              {f.label}
              {f.kind === "list" && (
                <span className="font-normal"> (comma separated)</span>
              )}
              <input
                className={`${field} mt-1 font-mono`}
                inputMode={f.kind === "number" ? "decimal" : undefined}
                value={value[f.key]}
                onChange={(e) =>
                  onChange({ ...value, [f.key]: e.target.value })
                }
              />
            </label>
          ),
        )}
      </div>
      <p className="text-sm">{schema.limits}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="primary-button" onClick={onRun}>
          Run simulation
        </button>
        <button type="button" className="soft-button" onClick={onLoadExample}>
          Load example
        </button>
      </div>
      {error && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}
