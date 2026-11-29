// Typed forms for the advanced page. Limits are enforced by the builders in
// logic/advancedSimulations.js; the text here only tells people what they are.
const num = (key, label) => ({ key, label, kind: "number" });
const txt = (key, label) => ({ key, label, kind: "text" });
const items = (limit) => ({
  key: "items",
  label: "Items",
  kind: "table",
  max: limit,
  columns: [txt("id", "Name"), num("weight", "Weight"), num("value", "Value")],
});
const edges = {
  key: "edges",
  label: "Edges",
  kind: "table",
  max: 32,
  columns: [
    txt("source", "Source"),
    txt("target", "Target"),
    num("weight", "Weight"),
  ],
};
const matching = {
  limits: "Text up to 200 characters. Pattern up to 80 characters.",
  fields: [txt("text", "Text"), txt("pattern", "Pattern")],
};
const twoStrings = {
  limits: "Each string has up to 20 characters.",
  fields: [txt("a", "First string"), txt("b", "Second string")],
};
const nodes = { key: "nodes", label: "Nodes", kind: "list", of: "word" };

export const inputSchemas = {
  "fractional-knapsack": {
    limits: "Up to 12 items. Weights must be above 0.",
    fields: [num("capacity", "Capacity"), items(12)],
  },
  "job-scheduling": {
    limits: "Up to 12 jobs. Deadlines are whole numbers from 1 to 20.",
    fields: [
      {
        key: "jobs",
        label: "Jobs",
        kind: "table",
        max: 12,
        columns: [
          txt("id", "Name"),
          num("deadline", "Deadline"),
          num("profit", "Profit"),
        ],
      },
    ],
  },
  "bellman-ford": {
    limits: "Up to 8 nodes and 32 directed edges.",
    fields: [nodes, txt("start", "Start node"), edges],
  },
  "floyd-warshall": {
    limits: "Up to 8 nodes and 32 directed edges.",
    fields: [nodes, edges],
  },
  "string-matching": matching,
  "rabin-karp": matching,
  kmp: matching,
  "zero-one-knapsack": {
    limits:
      "Capacity is a whole number up to 20. Item weights are whole numbers from 1 to 20.",
    fields: [num("capacity", "Capacity"), items(12)],
  },
  lcs: twoStrings,
  "edit-distance": twoStrings,
  lis: {
    limits: "Up to 20 whole numbers.",
    fields: [{ key: "values", label: "Values", kind: "list" }],
  },
};

// Builder input -> editable strings.
export const toForm = (schema, input) =>
  Object.fromEntries(
    schema.fields.map((f) => [
      f.key,
      f.kind === "list"
        ? input[f.key].join(", ")
        : f.kind === "table"
          ? input[f.key].map((row) =>
              Object.fromEntries(
                f.columns.map((c) => [c.key, String(row[c.key])]),
              ),
            )
          : String(input[f.key]),
    ]),
  );

const toNumber = (s, label) => {
  const n = s.trim() === "" ? NaN : Number(s);
  if (Number.isNaN(n))
    throw new Error(`${label} must be a number. Type digits only.`);
  return n;
};

// Editable strings -> the object the builders take.
export const toInput = (schema, form) =>
  Object.fromEntries(
    schema.fields.map((f) => {
      const v = form[f.key];
      if (f.kind === "number") return [f.key, toNumber(v, f.label)];
      if (f.kind === "text") return [f.key, v];
      if (f.kind === "list") {
        const parts = v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        return [
          f.key,
          f.of === "word"
            ? parts
            : parts.map((p) => {
                if (!/^-?\d+$/.test(p))
                  throw new Error(
                    `${f.label}: use whole numbers separated by commas.`,
                  );
                return Number(p);
              }),
        ];
      }
      return [
        f.key,
        v.map((row) =>
          Object.fromEntries(
            f.columns.map((c) => [
              c.key,
              c.kind === "number"
                ? toNumber(row[c.key], `${f.label}: ${c.label}`)
                : row[c.key],
            ]),
          ),
        ),
      ];
    }),
  );
