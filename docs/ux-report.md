# UX report and plan: one simulation system for every algorithm

Written on 29 November 2026. It is based on [ux-review.md](ux-review.md) and needs approval before Phase 3.

## 1. Findings ranked by impact on learning

1. **On the advanced pages, students meet JSON before they meet the algorithm.** This covers greedy, DP, string matching and Bellman-Ford. The first screen is a JSON text box and a paragraph of limits for twelve algorithms. On a phone the simulation starts about one and a half screens down.
2. **Four algorithms don't animate.** Fractional knapsack, job scheduling, Floyd-Warshall and Bellman-Ford re-render a table at each step and ignore the active cell. A student sees numbers change but can't see which ones changed or why.
3. **Narration is in a different place on every page, or missing.** It's the most useful text on the page. The array pages put it under the stage, N-Queens puts it in a small top-right corner, and the advanced pages show a status line about the "live model" instead.
4. **There are three playback controls with three speed units:** milliseconds, 0.5–4×, and linked-list presets. Students relearn the controls on each page, and "Finish operation / Cancel operation" means nothing on pages that don't change a data structure.
5. **The code isn't linked to the step on the array pages.** Sorting and searching show pseudocode that never highlights. Every other page has a synced C++ panel.
6. **State colors don't hold up.** In light mode, compare-orange and sorted-green fall below 3:1 against white. In dark mode the orange falls outside the dark lightness band. Graph node states are color-only, with no legend.
7. **Accessibility gaps:**
   - framer-motion animations ignore reduced motion.
   - Narration isn't announced to screen readers.
   - Playback has no keyboard shortcuts.
   - The LCS grid has 39 ARIA violations in dark mode.
   - Home has contrast failures.
8. **The Home page and the page headers use template styling:** all-caps eyebrows, "Premium learning lab", and bento cards with `/SORTING` labels. This is low impact on learning, so it's last.

## 2. Design direction: a worked example on squared paper

Students learn these algorithms by working them by hand on squared paper. They write the array, circle the two cells being compared, cross out what they reject, and tick what's final. The app already draws a grid background, so the direction is to take that seriously and treat every simulation as a **worked example**: values in cells, a small set of marks, and one sentence saying what just happened.

That gives one rule that every view follows:

> **Three ink colors, and everything else is a mark.**

The palette validator showed that only three state colors stay distinguishable from each other in both themes and for every type of color blindness (results in §2.2). So each view uses at most three colors, and every other state is drawn as a shape.

### 2.1 Tokens

| Token             | Light                         | Dark                          | Use                                                                                                          |
| ----------------- | ----------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Paper             | `#ffffff` on a `#f8fafc` grid | `#0f172a` on a `#0b1222` grid | Stage surface                                                                                                |
| Ink               | `#0f172a`                     | `#e2e8f0`                     | All text, including the values inside cells. Text never takes a state color                                  |
| Rule              | `#cbd5e1`                     | `#334155`                     | Cell borders, gridlines, idle edges                                                                          |
| Looking (blue)    | `#257de0`                     | `#338ced`                     | The cells being read right now: compare, the current window, the cell being computed, the node being visited |
| Changing (orange) | `#f47230`                     | `#e76624`                     | What this step changes: swap, write, place a queen, choose an item, conflict or mismatch                     |
| Done (aqua)       | `#00b894`                     | `#00a888`                     | Final and correct: sorted, matched, in the solution, the DP answer path                                      |

**Marks (no color needed):**

| Mark           | Drawing                         | Use                                                                      |
| -------------- | ------------------------------- | ------------------------------------------------------------------------ |
| Ring           | A 2px ink outline               | Pivot, the current pointer (`i`, `j`, `lo`/`hi`), the start or goal node |
| Dashed outline | A dashed border                 | The DP cells the current cell depends on                                 |
| Cross (✕)      | A small icon in the cell corner | Rejected, mismatch, attacked square, item that doesn't fit               |
| Tick (✓)       | A small icon in the cell corner | Final, alongside the Done color                                          |
| Arrow          | Swap or dependency arrows       | Two swapped cells; a DP cell pointing to the cells it depends on         |
| Dimmed         | Ink at 35%                      | Out of range: pruned search space, a used-up array prefix                |

**How color is applied:** each state is a pale fill of its color at 12–16% with a 2px border in the full color, and the value stays in Ink. That keeps text contrast at AA whatever the state, and meets the validator's "relief" requirement for the two light-mode colors that fall under 3:1. The Changing state always has an icon too (⇄, ✕ or ♛), so it never relies on color alone.

**Type:**

- **Atkinson Hyperlegible** (sans) for all UI and narration. It was designed for low-vision legibility and keeps confusable glyphs apart (0/O, 1/l/I), which matters when students read indexes and values.
- Its tabular figures go in cells, so the columns line up.
- **JetBrains Mono** is used only in the code panel. Small labels never use monospace.
- **Scale:** 14 / 16 / 20 / 28 / 40. Line length stays under 72 characters.
- **Casing:** sentence case everywhere, with no all-caps eyebrows.

**Motion:**

- Each step transitions in 180 ms, with no springs or overshoot.
- Only what changed moves: two swapped cells slide, and a filled cell's value fades in.
- With reduced motion, the same step changes instantly. Wrapping the app in `<MotionConfig reducedMotion="user">` plus the existing CSS rule covers every animation.

### 2.2 Palette validation (dataviz validator, `--pairs all`)

| Set                                              | Light, surface `#ffffff`                                                                                     | Dark, surface `#0f172a`                                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| **Current** (blue, orange, emerald, red, violet) | Passes, but warns: orange 2.8:1 and emerald 2.54:1 are below 3:1                                             | **Fails:** the orange is outside the lightness band                         |
| A six-state set tried first                      | **Fails:** violet and blue are ΔE 0.4 for deutan; red and orange are ΔE 6.1 even with normal vision          | **Fails:** three of the checks                                              |
| **Proposed three-state set**                     | **Passes.** Worst CVD pair ΔE 12.6; normal vision ΔE 23.0; contrast warning relieved by in-cell value labels | **Passes.** Worst CVD pair ΔE 12.8; normal vision ΔE 19.4; all colors ≥ 3:1 |

### 2.3 Page layout (the same on every simulation page)

```
┌ Title · one-sentence description ─────────────────────────────┐
├ Input bar:  [8 values: 42 18 73 …]          [Example ▾] [Edit] ┤
├───────────────────────────────────────┬───────────────────────┤
│                                       │  C++ code             │
│   Stage                               │  ▸ active line        │
│   (ArrayView / GridView /             │                       │
│    BoardView / GraphView)             │                       │
│                                       │                       │
├───────────────────────────────────────┤                       │
│ Narration: "Compare 42 and 18. …"     │                       │
├───────────────────────────────────────┴───────────────────────┤
│ ⏮  ▶  ⏭  ↺     speed 1× ▾        Step 3 of 54 · comparisons 1  │
├───────────────────────────────────────────────────────────────┤
│ ▸ Steps   ▸ How it works & complexity                          │
└───────────────────────────────────────────────────────────────┘
```

- **Wide screens (1280 px and up):** the code sits beside the stage, because seeing the line run is the point.
- **Narrower screens:** the code collapses behind "Show code", as on the array pages now.
- **Mobile:** the stage comes first, with the controller pinned to the bottom of the card.
- **Alignment:** everything is left-aligned, and the stage centres its content.

### 2.4 Copy rules for narration

The text was checked with the humanizer skill.

- Use one or two short sentences. Say what happened, then why.
- Use the real values and indexes. Don't use em dashes or system words like "commit" or "live model".

| Algorithm           | Today                                                                                        | Proposed                                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Bubble sort         | Pass 1 — comparing index 0 (42) and 1 (18)                                                   | Compare 42 and 18. 42 is bigger, so they swap.                                                             |
| LCS                 | (a status line)                                                                              | A matches A, so this cell is the diagonal plus 1: 2.                                                       |
| KMP                 | Mismatch after 3 matched characters; fall back to lps[2] = 1 instead of re-reading the text. | Mismatch after 3 matched characters. Slide the pattern using LPS[2] = 1 instead of going back in the text. |
| Fractional knapsack | (a table re-render)                                                                          | B has the best value per kg left (5.0). It fits, so take all 20 kg.                                        |
| N-Queens            | Checking if row 0, column 0 is safe.                                                         | Try row 2. Every column is attacked, so remove the queen in row 1 and try its next column.                 |

## 3. Component system

The brief's component list is kept, but **each component is built from the one that already exists**, so nothing is written twice. All of them go in `src/components/sim/`, and their props are documented in `src/components/sim/README.md`.

| Component                                | Built from                                                                          | What changes                                                                                                                                                                                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **StepModel** (`src/logic/stepModel.js`) | The `event`, `explanation`, `markers` and `state` fields that builders already emit | A `toStep()` adapter normalizes every builder family to one shape (below). Builders are migrated to emit this shape directly where cheap                                                                                                              |
| **StepController**                       | `PlaybackBar` (three variants) and `usePlayback`                                    | One component and one hook. Speed in ×. Keyboard: Space plays and pauses, ←/→ step, Home/End jump to the ends. Shows "Step N of M"                                                                                                                    |
| **NarrationPanel**                       | The array page's status box                                                         | `aria-live="polite"` while stepping manually, quiet while playing. Shows `step.narration` and an optional state chip                                                                                                                                  |
| **CodePanel**                            | `CodeViewer` (anchor-synced)                                                        | Replaces the pseudocode `pre` on the array pages. It highlights the line from `step.anchor`                                                                                                                                                           |
| **ArrayView**                            | `ArrayStage` / `VisualizationBars`                                                  | Reads the `marks` and draws the bars and cells with the tokens and marks above. Supports bars or cells, swap arrows, and pointer rings                                                                                                                |
| **GridView**                             | The `DpTable` in `AdvancedPage`                                                     | Generalized for DP tables (knapsack, LCS, edit distance, Floyd-Warshall, Bellman-Ford rounds), the KMP LPS row, and the string-matching text and pattern alignment. It draws dependency arrows and uses `role="grid"`, which fixes the 39 ARIA errors |
| **BoardView**                            | `NQueensVisualization`                                                              | Uses the tokens: queens get ♛, attacked squares get ✕, the current row gets a ring                                                                                                                                                                    |
| **GraphView**                            | `GraphVisualization` and `GraphColoringVisualization`                               | One component. It adds a state legend, the node color is the solution color for coloring, and the state mark sits beside the node                                                                                                                     |
| **InputPanel**                           | The array page's input bar and the per-page forms                                   | Takes a small schema per algorithm (fields, limits and a default). It replaces the JSON text box and validates inline                                                                                                                                 |
| **ComplexityCard**                       | `ComplexitySummary`                                                                 | Unchanged apart from the tokens                                                                                                                                                                                                                       |
| **ItemsView**                            | _new: the only new view_                                                            | A list of items or jobs with chosen, partial and rejected states. Used by fractional knapsack and job scheduling, with a capacity bar or a timeline of slots                                                                                          |

**StepModel shape:**

```js
{
  type: "compare" | "swap" | "write" | "place" | "remove" | "backtrack" |
        "fill" | "match" | "mismatch" | "choose" | "reject" | "done",
  narration: "Compare 42 and 18. 42 is bigger, so they swap.",
  anchor: "compare",            // a C++ `// @anchor` name, so the code panel highlights it
  state: { /* view data: array, grid, board, graph, items */ },
  marks: { looking: [], changing: [], done: [], ring: [], deps: [], crossed: [], dimmed: [] },
  metrics: { comparisons: 1, swaps: 0 }
}
```

The views render only `state` and `marks`. They never know which algorithm is running.

## 4. Before and after

### Bubble sort (`/algorithm/bubble-sort`)

**Before:** the layout is already the right shape. Problems:

- The pseudocode doesn't highlight the running line.
- Compare-orange is 2.8:1 on white.
- The narration uses a dash and a "Pass 1 —" prefix.
- The playback bar is the "learning" variant, with its own speed presets.

**After:**

- The same layout, with the C++ panel beside the stage on wide screens, highlighting `if (a[j] > a[j+1])` while two bars are blue.
- During the swap the two bars turn orange with a ⇄ arrow and slide 180 ms into each other's places. Sorted bars turn aqua with a ✓. The `i` and `j` pointers are rings under the indexes.
- The narration reads "Compare 42 and 18. 42 is bigger, so they swap." and is announced when stepping.
- The shared controller works with Space and the arrow keys.
- The behaviour and the step count (54) are unchanged.

### Longest common subsequence (`/algorithm/lcs`)

**Before:**

- The page opens on a JSON box with twelve algorithms' worth of limits.
- The DP grid works, but its cells trigger 39 ARIA errors in dark mode.
- The controls say "Finish operation" and "Cancel operation".
- The status line talks about the live model, and the code panel sits far below the grid.

**After:**

- **Input:** two text fields, "First string" (ABCBDAB) and "Second string" (BDCABA), each limited to 20 letters and validated as you type.
- **Grid:** a GridView with the strings along the edges. The current cell is blue. Its dependency cells get dashed outlines and arrows: the diagonal on a match, or up and left otherwise.
- **Narration:** "A matches A, so this cell is the diagonal plus 1: 2."
- **End of run:** the traceback path turns aqua cell by cell, and the answer appears as text: **LCS = 4, "BCBA"**.
- **Code and controls:** the code panel sits beside the grid and highlights `dp[i][j] = dp[i-1][j-1] + 1`. The controller is the same one as on the bubble sort page.

## 5. Input and output by algorithm group

| Group           | Algorithms                                                               | Input (default example)                                                                     | Stage                                                                                                                                                                       | Final output shown                                                                   |
| --------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Sorting         | bubble, selection, insertion, merge, quick, heap, shell, counting, radix | 2–20 integers, 1–999 (the current examples)                                                 | ArrayView (bars)                                                                                                                                                            | The sorted array in aqua, plus comparisons and swaps (writes for counting and radix) |
| Searching       | linear, binary                                                           | An array plus a target. Binary search offers "Sort and apply"                               | ArrayView (cells), with `lo`/`mid`/`hi` rings and the discarded half dimmed                                                                                                 | "Found 64 at index 4", or "64 is not in the array", plus the comparison count        |
| Greedy          | fractional knapsack                                                      | Capacity (50) plus up to 12 items with name, weight and value (A 10/60, B 20/100, C 30/120) | ItemsView sorted by value per kg, plus a capacity bar                                                                                                                       | The items taken (full or fractional %) and the total value (240)                     |
| Greedy          | job scheduling                                                           | Up to 12 jobs with name, deadline (1–20) and profit                                         | ItemsView sorted by profit, plus a timeline of slots                                                                                                                        | The schedule by slot, the rejected jobs crossed out, and the total profit            |
| Backtracking    | N-Queens                                                                 | Board size 4–6                                                                              | BoardView: queens ♛, attacked ✕, current row ringed, backtracks in orange                                                                                                   | The solutions found, with a pager to step through each board                         |
| Backtracking    | graph coloring                                                           | A graph (builder or examples) plus a color count (2–4)                                      | GraphView: node fill is the assigned color, the node being tried is ringed, conflicts are ✕                                                                                 | A valid coloring or "No coloring with k colors", plus the solution count             |
| DP              | LCS, edit distance                                                       | Two strings, ≤ 20 letters each                                                              | GridView: dependency arrows, then the traceback path                                                                                                                        | The length or distance, plus the subsequence or edit script                          |
| DP              | 0/1 knapsack                                                             | Capacity ≤ 20 plus whole-number items                                                       | GridView (items × capacity)                                                                                                                                                 | The best value plus the chosen items, traced back                                    |
| DP              | LIS                                                                      | Up to 20 integers                                                                           | ArrayView (values) over a one-row GridView (dp[i]), with a parent arrow                                                                                                     | The length plus the subsequence highlighted in the array                             |
| DP              | Floyd-Warshall                                                           | Up to 8 nodes and 32 directed weighted edges                                                | GridView (distance matrix), with the cells `i→k` and `k→j` as dependencies and the updated cell orange; a GraphView inset highlights the path through k                     | The final matrix, plus "Negative cycle through …" when there is one                  |
| String matching | naive, Rabin-Karp, KMP                                                   | A text (≤ 200) plus a pattern (≤ 80)                                                        | GridView: a text row with the pattern row sliding under it. Compares are blue, matches aqua, mismatches orange with ✕. Rabin-Karp adds hash chips, and KMP adds the LPS row | All match positions, with each match outlined in the text                            |

## 6. Scope: choose one

### Option A: the full brief

Build all eleven components and migrate every algorithm page, including sorting and searching, to the StepModel, the new views and the new inputs. Restyle every page with the tokens.

- **Size:** the largest. It touches every page and builder family (about 40 files plus tests).
- **Risk:** the highest. Sorting and searching work well today and have the deepest browser-test coverage, so migrating their stage risks regressions for small learning gain.

### Option B: the recommended path

Fix what hurts learning, using the same component system, but don't rewrite views that already work.

1. **Shared pieces first:**
   - StepModel adapter, StepController, NarrationPanel and CodePanel.
   - Use them on every page, including sorting and searching (their pseudocode becomes synced C++).
   - Apply the tokens and marks to the existing views.
   - Add the reduced-motion wrapper, keyboard shortcuts and live-region narration.
   - Fix the LCS ARIA errors and the Home contrast failures.
2. **Real gaps second:**
   - Build ItemsView, and animate fractional knapsack and job scheduling with it.
   - Generalize GridView, and animate Floyd-Warshall and Bellman-Ford with it.
   - Replace the JSON box with per-algorithm InputPanel schemas.
3. **What doesn't change:**
   - ArrayStage, BoardView and the DP, KMP and Rabin-Karp grids keep their rendering logic and take the new tokens and marks.
   - No routes change, and the existing tests keep passing.

- **Size:** about half of Option A.
- **What you get:** every page uses the same controller, code panel, narration and colors, and the four static algorithms animate. That covers every finding in §1.
- **What it skips:** rewriting the sorting and searching stages onto a new ArrayView, and the Home redesign (finding 8). Both can follow later.

**Recommendation:** Option B. If you want the brief exactly as written, choose Option A, and the sorting/searching migration will run last behind its own browser tests.

### Under either option

- Each phase gets its own commit on `ux-simulations`.
- Every step generator gets a test comparing its final output to an independent reference implementation.
- `npm run check` and `npm run test:e2e` must pass before each report.
- **No SEO work:** SEO is out of scope at your request, so `test:seo` isn't run.

## 7. Questions for approval

1. Option A or Option B?
2. The design direction is the squared-paper worked example, with three ink colors plus marks, Atkinson Hyperlegible and JetBrains Mono. Go ahead, or would you prefer to keep Inter and the current look and only fix the colors?
3. Can the Home page redesign (finding 8) wait until after Phase 4?
