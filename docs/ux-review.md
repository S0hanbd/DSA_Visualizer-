# UX review: DSA Visualizer (student lens)

Reviewed on 29 November 2026, on branch `ux-simulations` at `a15e72c`.

**Evidence:**

- Screenshots of 18 routes: light and dark at 1440×900, plus 390×844 mobile for four routes.
- axe-core with the wcag2a and wcag2aa rules, in both themes.
- An emulated `prefers-reduced-motion` run.
- A code inventory of every page and shared component.

The raw captures are in `test-results/ux-audit/`. That folder is gitignored, so re-run its `run.mjs` to regenerate them.

**The question for every element:** does this help a student see what the algorithm does at this step, and why?

## Summary

The array pages (sorting and searching) already meet the standard we want. The visualization comes first, then one narration line, then controls inside the same card, with the code one click away. The other page families each grew their own controls, input forms, speed units and wording.

The biggest learning problem is the **advanced page** (greedy, DP, string matching, Bellman-Ford). It opens with a raw JSON text box and a paragraph of limits for unrelated algorithms. The simulation sits below the fold, and the controls use system words like "Finish operation" and "commits the live model". Four algorithms on that page still only re-render a table at each step: fractional knapsack, job scheduling, Floyd-Warshall and Bellman-Ford.

Accessibility is good in places but uneven:

- **Reduced motion** is honoured in CSS, but most framer-motion animations ignore it.
- **Step narration** is not announced to screen readers on most pages.
- **Graph node states** are shown by color alone.
- **axe found two problems:** 39 violations on LCS (dark theme) and contrast failures on Home.

## Shared chrome

| Element                                             | Why it exists                     | Helps a student?                                                                                                                                                   | Change                                                                                                                                                      |
| --------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header (logo, "Premium learning lab", theme toggle) | Identity, home link, theme        | Partly. The tagline is marketing and says nothing to a student                                                                                                     | Replace the tagline with the page's topic, or drop it. Keep the theme toggle and give it a visible text label for screen readers                            |
| Mobile "Choose visualization" select                | Navigation without the sidebar    | Yes, but the select is narrow and truncates long names ("Longest Common S…")                                                                                       | Use a full-width topic switcher on mobile                                                                                                                   |
| Sidebar (categories, xl only)                       | Moving between related algorithms | Yes, comparing neighbouring algorithms is how students learn                                                                                                       | Keep it. Mark the current page with `aria-current`. It isn't on the array pages, so navigation differs between page families: show it everywhere or nowhere |
| Footer                                              | Site links                        | No. It is a large dark block under every simulation, and its "Premium lab" copy repeats marketing                                                                  | Shrink it on algorithm pages                                                                                                                                |
| Home hero ("SIMULATE ALGORITHMS IN REAL TIME.")     | First impression                  | Weakly. The all-caps display type and the bento cards with `/SORTING` eyebrows and a "47+" stat are template styling. They don't show what a simulation looks like | Lower priority. Put a live mini-simulation in the hero instead of decorative cards, and lead with search                                                    |
| Home search and category chips                      | Finding an algorithm              | Yes                                                                                                                                                                | Keep. Fix the axe contrast failures on the chips and cards (4 in light, 1 in dark) and one `aria-prohibited-attr`                                           |
| Algorithm cards                                     | Browsing                          | Yes                                                                                                                                                                | Keep. Their hover springs ignore reduced motion (`AlgorithmCard.jsx:53`)                                                                                    |

## The simulation page, element by element

| Element                                                  | Why it exists                                              | Helps a student?                                                                                                                                          | Change                                                                                                                                                                                                                |
| -------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page title and description                               | Says what the algorithm does                               | Yes                                                                                                                                                       | Keep, in one sentence. Drop the all-caps category eyebrows ("GREEDY", "N-QUEENS VISUALIZATION"): the sidebar already says this                                                                                        |
| Input: array pages                                       | Lets students try their own data                           | Yes. It's a compact summary with "Edit input", examples and Randomize                                                                                     | **This is the pattern to copy**                                                                                                                                                                                       |
| Input: advanced page JSON text box                       | One generic input for every algorithm                      | **No.** Students have to read and write JSON, and the limits paragraph covers twelve unrelated algorithms                                                 | Replace it with typed fields per algorithm (an items table, two strings, a text and pattern), validated inline and with a default example loaded. Show only the limits for this algorithm                             |
| Input: graph builder                                     | Lets students build their own graph                        | Yes                                                                                                                                                       | Keep. Dragging nodes needs a keyboard alternative (arrow-key nudge exists, but there's no add-node or add-edge without a pointer)                                                                                     |
| Playback controls                                        | Moving through steps                                       | Yes, it's the core interaction. But there are **three implementations** with different speed units (ms slider, 0.5–4× presets, linked-list presets)       | One step controller everywhere: Previous, Play/Pause, Next, Reset, a speed control in one unit (×), and "Step N of M"                                                                                                 |
| "Finish operation" / "Cancel operation"                  | Commit or roll back a mutation on the data structure pages | Only on data-structure pages. On the advanced pages they mean nothing to a student                                                                        | Hide them where nothing is being changed. Rename them to "Skip to end" and "Undo operation"                                                                                                                           |
| Status line ("Live model — ready for a new operation")   | Debug-style state                                          | No                                                                                                                                                        | Replace it with the narration line                                                                                                                                                                                    |
| Visualization                                            | The algorithm itself                                       | Yes, where it animates per element: bars, linked lists, trees, graphs, the N-Queens board, the DP grid for LCS/edit distance/knapsack, KMP and Rabin-Karp | Fractional knapsack, job scheduling, Floyd-Warshall and Bellman-Ford need per-element views. They currently re-render a table and ignore `state.active`                                                               |
| Legend                                                   | Explains the state colors                                  | Yes, on the array and DP pages                                                                                                                            | Add one to the graph views (they are color-only) and to the N-Queens board. Every state also needs a second cue besides color (an icon, outline or label)                                                             |
| Narration ("Pass 1 — comparing index 0 (42) and 1 (18)") | Says what just happened                                    | **Yes, the most useful text on the page**                                                                                                                 | One narration panel on every page, directly under the visualization. Announce it with `aria-live="polite"` when stepping manually. It's currently missing on most pages, and on N-Queens it is a small top-right note |
| Stats (comparisons, swaps)                               | Links the steps to complexity                              | Yes                                                                                                                                                       | Keep. Show it on every page that counts something (cells filled, characters compared)                                                                                                                                 |
| Step log / history                                       | Lets students revisit steps                                | Yes when collapsed. As a long always-open list it is noise                                                                                                | Keep it collapsed by default, as on the array pages                                                                                                                                                                   |
| C++ code panel                                           | Links the idea to real code                                | Yes, when the highlighted line follows the step                                                                                                           | There are two implementations: the anchor-synced CodeViewer, and a pseudocode `pre` on the array pages that isn't synced. Use one code panel everywhere, synced to the current step                                   |
| Complexity card                                          | Big-O with explanation                                     | Yes, the explanations are good                                                                                                                            | Keep. Collapsed under "Algorithm guide & complexity" works well                                                                                                                                                       |

## Accessibility

**Contrast**

- axe flags Home: 4 color-contrast violations in light (chip and card text on translucent backgrounds) and 1 in dark.
- Every algorithm page passes contrast in both themes.
- N-Queens cell coordinates (`0,0`) are low-contrast grey on grey, which axe misses because it's decorative-looking text. Raise it or drop it.

**ARIA**

- LCS (dark) has 39 `aria-prohibited-attr` violations: the DP grid cells put `aria-label` on plain `div`s. Give the cells `role="gridcell"` inside a `role="grid"`, or move the label to visible text.
- Home has one `aria-prohibited-attr`, on `.my-6`.

**Keyboard**

- Every control is a real button.
- Playback has no shortcuts outside the linked-list workspace. Add Space (play/pause) and ←/→ (step) to the shared controller.
- Tree pan and zoom are pointer-only, and tree nodes aren't focusable.

**Labels**

- Inputs are labelled.
- The graph "Reset" button needs an `aria-label` that explains it refits the view.
- One unlabelled input on the Design page.

**Reduced motion**

- CSS honours it with a global reset, and so do the route transitions, the Home previews, the array stage and the linked lists.
- These ignore it, because framer-motion springs are not covered by CSS:
  - `GraphVisualization`, `TreeVisualization`, `VisualizationBars`
  - the stack, queue and circular-queue views
  - `NQueensVisualization`, `AlgorithmCard`
- In the emulated run, Home, Dijkstra and N-Queens still had running transitions.
- **One fix covers all of them:** wrap the app in `<MotionConfig reducedMotion="user">`.

**Color only**

- Graph node states (visited, active, open set, path) are color-only with no legend.
- Array bars have a legend but no non-color cue.

## What to keep

- The array page layout and copy.
- The narration sentences: concrete, with values and indexes.
- The anchor-based code sync (`// @event` in the C++ source).
- The complexity explanations.
- The red-black R/B badges: a good non-color cue.
- The DP grid's active/dependency/path highlighting.

## Not covered

- Firefox and Safari.
- Screen-reader walkthroughs with a real reader. Only axe and code reading were used.
- Graph coloring and the stack/BST pages were captured idle, because the capture script couldn't start them.
- Touch gestures.
