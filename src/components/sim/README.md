# Simulation components

These components draw every simulation page. They follow the rule from `docs/ux-report.md` §2: three state colors (looking, changing, done), and everything else is a mark (ring, dashed dependency outline, cross, tick, dimmed). The views render only `state` and `marks` from the StepModel. They never know which algorithm is running.

Props are listed as the code destructures them. A prop with no default is required in practice, or it is optional with no effect when left out.

## StepModel

`toStep(raw, family, slug)` in `src/logic/stepModel.js` turns one raw builder step into this shape:

```js
{
  type,       // one of STEP_TYPES, "info" when nothing matches
  narration,  // explanation, else status, else "Step"
  anchor,     // source event name, used by CodePanel to highlight a line, or null
  state,      // view data: grid, items, board, graph and so on
  marks,      // object with one array of keys for each name in MARK_KEYS
  metrics,    // the raw metrics object, or {}
  raw,        // the original step
}
```

`toSteps(rawSteps, family, slug)` maps `toStep` over an array. `family` decides where `state` comes from: `"advanced"` reads `raw.state`, `"graph"` reads `raw.markers`, and any other family uses the whole raw step.

`STEP_TYPES`:

```js
[
  "compare",
  "swap",
  "write",
  "place",
  "remove",
  "backtrack",
  "fill",
  "match",
  "mismatch",
  "choose",
  "reject",
  "visit",
  "done",
  "info",
];
```

`MARK_KEYS`:

```js
["looking", "changing", "done", "ring", "deps", "crossed", "dimmed"];
```

`marks` maps each mark name to a list of keys. A key is `"r,c"` for grid cells, an index or an id for items, and an `itemId` for slots.

## Shared helpers

`marks.js` holds the rendering helpers that GridView, ItemsView and Legend share. They are not components.

| Export                  | Returns                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `cellMarks(marks, key)` | Booleans for `dep`, `looking`, `changing`, `done`, `ring`, `crossed` and `dimmed` for one key |
| `markClass(m)`          | Border classes. Marked cells get a 2px border, dashed for dependencies                        |
| `markStyle(m)`          | Inline style from tokens only. The text stays in `--sim-ink`                                  |
| `cornerGlyph(m)`        | `✕` for crossed, `✓` for done, otherwise `null`                                               |
| `changingIcon(m, icon)` | `icon` (default `⇄`) for changing cells, otherwise `null`                                     |

## StepController

Playback bar with Previous, Play or Pause (or Replay), Next, Reset, an optional random button, a speed slider and a step counter.

| name          | type                                    | default                                | description                                                                                                                                                                  |
| ------------- | --------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isPlaying`   | boolean                                 | none                                   | Shows Pause instead of Play                                                                                                                                                  |
| `speed`       | number                                  | none                                   | Delay in ms between steps. The slider maps it to 0.5×, 1×, 2× or 4×                                                                                                          |
| `setSpeed`    | function                                | none                                   | Called with the new delay in ms                                                                                                                                              |
| `currentStep` | number                                  | none                                   | Zero-based index of the current step                                                                                                                                         |
| `totalSteps`  | number                                  | none                                   | Number of steps. Zero shows "Step 0 of 0"                                                                                                                                    |
| `onPrevious`  | function                                | none                                   | Previous button and Left arrow                                                                                                                                               |
| `onPlay`      | function                                | none                                   | Play button and Space                                                                                                                                                        |
| `onPause`     | function                                | none                                   | Pause button and Space while playing                                                                                                                                         |
| `onNext`      | function                                | none                                   | Next button and Right arrow                                                                                                                                                  |
| `onReset`     | function                                | none                                   | Reset button and Home                                                                                                                                                        |
| `onEnd`       | function                                | `undefined`                            | If set, shows the "Last step" button and enables the End key (ignored at the last step)                                                                                      |
| `onRandom`    | function                                | `undefined`                            | If set, shows the random button                                                                                                                                              |
| `randomLabel` | string                                  | `"Random Array"`                       | Label of the random button                                                                                                                                                   |
| `disabled`    | boolean                                 | `false`                                | Disables every button and ignores the keyboard                                                                                                                               |
| `children`    | node                                    | none                                   | Extra controls, shown after the random button                                                                                                                                |
| `status`      | string                                  | none                                   | Text placed before "Step N of M"                                                                                                                                             |
| `resetLabel`  | string                                  | `"Reset"`                              | Label of the reset button                                                                                                                                                    |
| `variant`     | `"default"`, `"learning"` or `"linked"` | `"default"`                            | `"learning"` and `"linked"` add a CSS class. `"linked"` also changes the reset label and the default delay. `"default"` makes the step counter a `role="status"` live region |
| `onReplay`    | function                                | `undefined`                            | When the run is at the end, Play becomes Replay and calls this                                                                                                               |
| `baseDelay`   | number                                  | `1600` for `"linked"`, otherwise `600` | Delay in ms at 1×. Speed multipliers are `baseDelay / delay`                                                                                                                 |

Keyboard shortcuts. They work when focus is not in an input, textarea, select or content-editable element, and when no Ctrl, Meta or Alt key is held:

| Key   | Action                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ |
| Space | Pause if playing. At the end, call `onReplay` if given. Otherwise play. A focused button or link keeps its own Space behaviour |
| ←     | Previous step, unless at the start                                                                                             |
| →     | Next step, unless at the end                                                                                                   |
| Home  | Reset                                                                                                                          |
| End   | Jump to the last step, only when `onEnd` is given                                                                              |

## NarrationPanel

Shows the sentence for the current step, with an optional label above it.

| name        | type    | default | description                                                                                                                         |
| ----------- | ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `narration` | string  | none    | Text of the current step                                                                                                            |
| `label`     | string  | none    | Small heading above the text. Not shown when empty                                                                                  |
| `isPlaying` | boolean | none    | Sets the live region. While playing, `aria-live` is `"off"` so the text does not get read on every step. Otherwise it is `"polite"` |

The panel always has `aria-atomic="true"`, so a screen reader reads the whole sentence when it changes.

## CodePanel

C++ or JavaScript source with the active line highlighted and scrolled into view. The panel scrolls itself, not the page.

| name            | type                              | default                      | description                                                                                                                                             |
| --------------- | --------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`          | string                            | none                         | Source text. Ignored when `algorithm` is set                                                                                                            |
| `activeLine`    | number                            | none                         | Line to highlight. Ignored when `algorithm` is set                                                                                                      |
| `language`      | `"cpp"`, `"javascript"` or `"js"` | `"cpp"`                      | Sets the title, badge and highlighter. Any other value uses C++                                                                                         |
| `algorithm`     | string                            | none                         | If set, the code and active line come from `highlightedLine(algorithm, step, mode)` in `src/data/educationalCode.js`                                    |
| `step`          | object                            | `{}` when `algorithm` is set | Passed to `highlightedLine`. Pass the StepModel step here                                                                                               |
| `mode`          | string                            | none                         | Source variant passed to `highlightedLine`. Only the priority queue uses it: `"min"` or `"max"` (default `"max"`) picks the min-heap or max-heap source |
| `clean`         | boolean                           | `false`                      | Removes `// @anchor` comments from the code and hides the source note                                                                                   |
| `wrapLongLines` | boolean                           | `false`                      | Wraps long lines instead of scrolling sideways                                                                                                          |

When `algorithm` is set and the step has an `event`, a note above the code shows the source event and line. Without a line, it says the step has no executable statement.

## GridView

A 2D table for DP tables, matrices and the string-matching rows. It draws dependency arrows as an SVG layer and uses `role="grid"`.

| name         | type                      | default                  | description                                                                         |
| ------------ | ------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| `rows`       | array of arrays           | none                     | Cell values. Columns are taken from `rows[0]`                                       |
| `rowHeaders` | array                     | none                     | Labels for each row. Adds a header column when set                                  |
| `colHeaders` | array                     | none                     | Labels for each column. Adds a header row when set                                  |
| `corner`     | node                      | none                     | Text in the top-left header cell. Shown only with `rowHeaders`                      |
| `marks`      | object                    | none                     | Mark name to list of `"r,c"` keys, as in StepModel                                  |
| `caption`    | string                    | none                     | Accessible name of the grid                                                         |
| `cellLabel`  | `(i, j, value) => string` | `Row i, column j: value` | Accessible name for each cell                                                       |
| `arrows`     | array of `{ from, to }`   | `[]`                     | Arrows between cells, with keys like `"r,c"`. Arrows are measured after each render |
| `icon`       | string                    | `"⇄"`                    | Icon for changing cells                                                             |

## ItemsView

A list of items or jobs, with chosen, partial and rejected states. It can also show a capacity bar or a timeline of slots. It is used by fractional knapsack and job scheduling.

| name       | type                          | default | description                                                                                                                               |
| ---------- | ----------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `items`    | array                         | none    | Each item: `{ id, label?, fields: [{ name, value }], fraction }`. `label` falls back to `id`. `fraction` is 0 to 1 and sets the chip text |
| `marks`    | object                        | none    | Mark name to list of item ids, as in StepModel                                                                                            |
| `capacity` | `{ used, total, unit? }`      | none    | Shows a bar. Each chosen item is drawn at its `weight` field times its `fraction`                                                         |
| `slots`    | array of `{ index, itemId? }` | none    | Shows a timeline of slots. An empty `itemId` shows a dash                                                                                 |

Chip text: "rejected" when the item is crossed, "N% taken" for a fraction between 0 and 1, and "chosen" when the item is done or its fraction is 1.

## BoardView

A square N by N board with row and column numbers on the edges. It uses `role="grid"` and labels each cell like "Row 1, column 2, queen".

| name      | type                           | default | description                                        |
| --------- | ------------------------------ | ------- | -------------------------------------------------- |
| `size`    | number                         | none    | Squares per side                                   |
| `cells`   | `(r, c) => { piece?, label? }` | none    | Content of each square. `piece: "queen"` draws ♛   |
| `marks`   | object                         | none    | Mark name to list of `"r,c"` keys, as in StepModel |
| `caption` | string                         | none    | Accessible name of the grid                        |

## Legend

A key for the marks that a view above it uses.

| name      | type                       | default | description                                                                                                                                                                   |
| --------- | -------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entries` | array of `{ mark, label, glyph? }` | none    | One swatch (an optional `glyph` replaces the default one) and label per entry. `mark` is a name from `MARK_KEYS`. `"deps"` uses the dependency style. Glyphs are shown for `changing` (⇄), `done` (✓) and `crossed` (✕) only |

## Tokens

All tokens are in `src/styles/tokens.css`. The light values are on `:root`. The dark values are on `:root.dark`. A token that dark mode does not redefine keeps its light value.

| Variable               | Light                                                                  | Dark                                                      |
| ---------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------- |
| `--sim-paper`          | `#ffffff`                                                              | `#0f172a`                                                 |
| `--sim-grid`           | `#f8fafc`                                                              | `#0b1222`                                                 |
| `--sim-ink`            | `#0f172a`                                                              | `#e2e8f0`                                                 |
| `--sim-ink-muted`      | `#475569`                                                              | `#94a3b8`                                                 |
| `--sim-rule`           | `#cbd5e1`                                                              | `#334155`                                                 |
| `--sim-looking`        | `#257de0`                                                              | `#338ced`                                                 |
| `--sim-changing`       | `#f47230`                                                              | `#e76624`                                                 |
| `--sim-done`           | `#00b894`                                                              | `#00a888`                                                 |
| `--sim-looking-tint`   | `color-mix(in srgb, var(--sim-looking) 14%, transparent)`              | Same expression, using the dark looking color             |
| `--sim-changing-tint`  | `color-mix(in srgb, var(--sim-changing) 16%, transparent)`             | Same expression, using the dark changing color            |
| `--sim-done-tint`      | `color-mix(in srgb, var(--sim-done) 16%, transparent)`                 | Same expression, using the dark done color                |
| `--sim-dimmed-opacity` | `0.35`                                                                 | `0.35` (not redefined)                                    |
| `--sim-font-ui`        | `"Atkinson Hyperlegible", Inter, ui-sans-serif, system-ui, sans-serif` | Same (not redefined)                                      |
| `--sim-font-code`      | `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`     | Same (not redefined)                                      |
| `--sim-step-duration`  | `180ms`                                                                | `180ms`, and `0ms` under `prefers-reduced-motion: reduce` |

## Usage example

Example only. The state shape and the algorithm slug depend on each page.

```jsx
const steps = toSteps(rawSteps, "advanced", "lcs");
const step = steps[current] ?? {
  state: {},
  marks: {},
  narration: "",
  anchor: null,
};
return (
  <>
    <StepController
      isPlaying={playing}
      speed={delay}
      setSpeed={setDelay}
      currentStep={current}
      totalSteps={steps.length}
      onPrevious={() => setCurrent(current - 1)}
      onNext={() => setCurrent(current + 1)}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onReset={() => {
        setPlaying(false);
        setCurrent(0);
      }}
    />
    <GridView rows={step.state.rows} marks={step.marks} caption="LCS table" />
    <NarrationPanel narration={step.narration} isPlaying={playing} />
    <CodePanel algorithm="lcs" step={step} />
  </>
);
```
