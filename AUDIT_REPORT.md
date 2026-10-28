# DSA Visualizer — Diagnostic Audit

Audit date: 21 October 2026. Scope: the complete application source, root configuration and documentation, directory layout, lockfile, generated build, and three standalone HTML prototypes.

Severity: **High** means a browser hang/crash, incorrect core algorithm behavior, or a dependency requiring security remediation; **Medium** means broken functionality or materially misleading educational behavior; **Low** means maintainability, polish, or documentation debt. Dependency severity is the registry's classification; actual exposure is discussed separately.

## 1. Project Overview & Completeness

This is a client-side React 18 learning application using Vite, React Router, Tailwind CSS, Framer Motion, Lucide icons, and Prism-based syntax highlighting. There is no backend, database, authentication, or server-side algorithm execution. Those are not prerequisites for its current purpose.

The source contains **55 files: 53 JavaScript/JSX files and two stylesheets, approximately 12,478 lines**. The algorithm catalog has **37 entries across 11 categories: 31 implemented entries and six explicitly marked Coming Soon**. Implemented entries do not all have complete educational code or every advertised operation.

| Area | Present | Completeness notes |
| --- | --- | --- |
| Sorting | Bubble, selection, insertion, merge, quick, heap, shell, counting, radix | Integer sorting probes pass; validation, statistics, and code highlighting need correction. |
| Searching | Linear and binary search | Binary search sorts a copy automatically; bound markers are generated but not rendered. |
| Linked lists | Singly, doubly, circular; insertion, search, deletion | Intermediate pointer visuals and circular deletion explanations are incomplete. No dedicated backward traversal control. |
| Stack and queues | Stack; linear queue; circular queue; min/max priority queue; queue using two stacks | Main algorithm routes work; two category aliases fail. Playback/model consistency varies by page. |
| Trees | BST, AVL insertion, three traversal orders, max-heap insertion | Binary Tree reuses BST behavior; AVL has a confirmed snapshot bug. No level-order traversal control despite its description. |
| Graphs | BFS, DFS, Dijkstra, Prim, Kruskal; graph construction and dragging | Undirected graph semantics; missing validation and disconnected-graph issues. |
| Backtracking | N-Queens for board sizes 4, 5, 6; graph coloring | Coloring eagerly enumerates every solution and can exhaust resources. |
| Site features | Search/filter catalog, theme persistence, playback, C++ viewer, execution log, complexity cards, design showcase | Accessibility, documentation, mobile layouts, and failure recovery need work. |

Directory responsibilities are broadly sensible: `src/pages` composes screens, `src/components` renders visualizations and controls, `src/logic` generates simulation steps, `src/data` supplies educational content, `src/hooks` holds contexts, and `src/styles` contains shared CSS. `inspiration` contains standalone prototypes rather than routed application features. `dist` is generated output and is currently tracked in Git. `node_modules` is ignored.

### Verification performed

- `npm.cmd run build`: **passed**, 3,068 transformed modules. Generated JavaScript: **1,269.48 kB**, **402.37 kB gzip**; Vite emitted a large-chunk warning. CSS: 81.94 kB.
- Parsed all 53 application JS/JSX files and all three prototype scripts: **no syntax errors**. Static AST checks found **no missing relative imports or unbound referenced identifiers**. This does not establish full type safety.
- Ran **900 deterministic randomized integer sorting cases** across all nine sorting builders: final output matched numeric sorting and inputs were not mutated.
- Ran **1,700 randomized structure operations** covering stack, circular queue, both priority-queue modes, and all three linked-list modes: **11,485 assertions passed** for final array state, FIFO/LIFO ordering, and heap invariants. These checks do not validate intermediate explanations or UI behavior.
- N-Queens produced the expected solution counts for sizes 4, 5, and 6: **2, 10, and 4**.
- Reproduced invalid-input failures, Dijkstra's nontermination in a child process with a 600 ms timeout, incorrect coloring of self-loops, stale AVL heights and later imbalance, and disconnected Kruskal reporting.
- `npm.cmd audit --json`: **18 affected package entries: 12 high, six moderate, zero critical**. Counts include transitive packages and advisory propagation; they are not 18 independently exploitable application vulnerabilities.
- No browser automation or C++ compiler was available through the current tools. Responsive rendering, pointer behavior, keyboard accessibility, and displayed C++ compilation therefore have static-review findings rather than browser/compiler verification.
- The production build reproduced the tracked build artifacts without a Git diff. No application code or dependencies were changed during this audit.

## 2. Critical Bugs & Logic Flaws

### B1 — High: Dijkstra hangs when the destination does not exist

**Location:** `src/logic/graphInteractive.js:211`, `src/pages/GraphPage.jsx:78`.

The page accepts arbitrary start/end IDs and checks only whether the strings are nonempty. For a missing destination, `previous[endId]` is `undefined`; `undefined !== null` passes the path-existence check. The reconstruction loop then remains at `undefined` forever, continuously prepending to the path and blocking the browser.

```js
buildDijkstraSteps([{ id: "A" }], [], "A", "F"); // Does not terminate
```

Loading Example Graph 2 also leaves the default destination `F` selected even though that graph has no `F`.

**Fix:** Validate that both endpoint IDs exist inside the builder and page. Reconcile endpoint selections after loading/clearing a graph. Reconstruct only a reachable path; stop on nullish parents and track visited parents to guard against cycles. Return a structured error step for invalid graphs.

### B2 — High: Graph coloring can freeze or exhaust the browser

**Location:** `src/logic/graphColoringSimulation.js:19`, `src/pages/GraphColoringPage.jsx:126`, `src/pages/GraphColoringPage.jsx:182`.

Every graph change synchronously enumerates all colorings and records the growing solution array in every step. There is no node, solution, step, or time limit. Six isolated vertices with three colors produced **729 solutions, 5,462 steps, and 1,988,712 stored solution references**. Larger sparse graphs grow rapidly. Dragging a node updates `nodes`, which reruns the entire solver on each pointer update even though adjacency did not change.

**Fix:** Separate graph topology from coordinates. Run generation explicitly against topology/color changes, move expensive work to a cancellable Web Worker, stream bounded batches of steps, and provide a search budget or solution limit with a clear completion/truncation status. Store each solution once and give steps a solution count or index.

### B3 — High: Accepted decimal inputs crash counting sort or corrupt sorting behavior

**Location:** `src/pages/AlgorithmPage.jsx:90`, `src/logic/simulations.js:1213`, `src/logic/simulations.js:1263`.

The common input parser accepts any finite number in `(0, 999]`, including decimals. Counting sort allocates `new Array(max + 1)`, which throws when the maximum is fractional. Fractional array keys also fail even when the maximum is an integer. Radix sort processes only integer digit positions and can finish without sorting decimals.

```js
buildCountingSortSteps([1.5, 2.5]); // RangeError: Invalid array length
buildRadixSortSteps([2.1, 2.05]).at(-1).array; // [2.1, 2.05]
```

Counting sort also throws on an empty direct-builder input. Because generation happens during rendering in `useMemo`, a thrown exception can unmount the application UI.

**Fix:** Require bounded integers for counting/radix sort inside both the parser and builders; reject invalid tokens with a useful message. Define empty-input behavior before calculating the maximum. Add route-level error recovery so an invalid simulation cannot take down the whole app.

### B4 — High: AVL snapshots retain stale heights and break later balancing

**Location:** `src/logic/treeInteractive.js:184`, `src/logic/treeInteractive.js:189`, `src/pages/TreePage.jsx:138`.

The insertion snapshot is pushed before ancestor heights are updated. If the final updates need no rotation, no subsequent snapshot captures those updates. The page commits the last snapshot, so later operations use stale heights. Inserting `[10, 20]` returns a root with height 1 rather than 2. Inserting these values through successive single-node operations eventually produces a node whose actual left/right subtree heights differ by more than one:

```text
21, 10, 7, 31, 12, 70, 58, 37, 26, 93, 33
```

**Fix:** Record a final snapshot after every insertion's height updates and rebalancing. Return the final model independently of presentation steps and use that model for subsequent operations. Add sequential insertion tests that recompute heights and verify the AVL balance condition at every node.

### B5 — High dependency findings: the lockfile needs security updates

**Location:** `package.json`, `package-lock.json`.

The live npm audit reported 18 affected package entries. All runtime and build tooling is declared under `dependencies`, so the audit's production classification alone does not establish browser exposure.

| Locked package | Finding / actual context | Action |
| --- | --- | --- |
| Vite 6.4.3 | Windows launch-editor command handling advisories affect the development toolchain. | Upgrade to a patched release; the reviewed advisory lists 6.4.4 as a patched Vite 6 release. Validate development/build behavior. |
| React Router / DOM 7.18.1 | Registry reports an RSC-mode CSRF issue. This application uses `BrowserRouter`, with no RSC server/action implementation found. | Update the router packages together; do not describe the reported server issue as proven exploitable in this SPA. |
| PostCSS 8.5.16 | Source-map loading/path traversal advisories concern processing attacker-controlled CSS/maps. | Update within a patched supported release and rerun the build/audit. No user-supplied CSS processing path was found here. |
| React Syntax Highlighter 15.6.6 → Refractor 3.6.0 → Prism 1.27.0 | Prism DOM-clobbering advisory; source strings in this app are repository-controlled. | Upgrade the highlighting dependency chain, test the component API, and confirm the vulnerable nested Prism copy is removed. |
| Tailwind 3.4.19 and its glob/parser chain | Several propagated build-tool denial-of-service findings. | Review patched dependency paths and any required Tailwind migration deliberately. |
| Other transitive entries | baseline-browser-mapping, braces, browserslist, chokidar, fast-glob, micromatch, nanoid, postcss-nested, postcss-selector-parser, source-map-js. | Refresh compatible fixes, inspect dependency ancestry, and rerun the audit; avoid a blind forced major upgrade. |

Advisory references: [Vite Windows launch-editor](https://github.com/advisories/GHSA-587h-7wmj-h5pm), [React Router RSC issue](https://github.com/advisories/GHSA-qwww-vcr4-c8h2), [PostCSS source-map traversal](https://github.com/advisories/GHSA-r28c-9q8g-f849), [Prism DOM clobbering](https://github.com/advisories/GHSA-x7hr-w5r2-h6wg).

### B6 — Medium: `/stack` and `/queue` redirect to the homepage

**Location:** `src/App.jsx:65`, `src/pages/StackPage.jsx:75`, `src/pages/QueuePage.jsx:74`.

These aliases render pages that derive the algorithm slug from the final URL segment. The catalog keys are `stack-array` and `linear-queue`, so `algorithmMap.stack` and `algorithmMap.queue` are undefined.

**Fix:** Redirect aliases to their canonical `/algorithm/...` URLs, or supply an explicit supported `overrideSlug` prop. Add route smoke checks for every declared alias.

### B7 — Medium: Graph weights and topology are insufficiently validated

**Location:** `src/pages/GraphPage.jsx:130`, `src/logic/graphInteractive.js:113`.

`parseInt(weight, 10)` silently truncates decimal/scientific input; negative values are accepted for Dijkstra despite its nonnegative-weight requirement. The builders assume edge endpoints exist, so a dangling endpoint can throw on `graph[e.source].push(...)`. Duplicate edges are allowed and are visually ambiguous because highlights identify edges only by endpoints.

**Fix:** Parse with `Number`, require a finite supported weight, reject negative weights for Dijkstra, validate endpoint membership in the logic layer, and define self-loop/parallel-edge policy. Use stable edge IDs if parallel edges are supported.

### B8 — Medium: Dijkstra's unreachable distances disappear

**Location:** `src/logic/graphInteractive.js:121`, `src/components/GraphVisualization.jsx:251`.

`JSON.parse(JSON.stringify(markers))` changes `Infinity` to `null`. The renderer checks for `Infinity` to display `∞`, so unvisited/unreachable distances are blank. A graph with isolated `A` and `B` yields `{ A: 0, B: null }` in its first snapshot.

**Fix:** Use explicit immutable copies or `structuredClone`, or model unreachable distances with a deliberate serializable value that the renderer recognizes.

### B9 — Medium: Graph coloring accepts impossible self-loop colorings

**Location:** `src/pages/GraphColoringPage.jsx:186`, `src/logic/graphColoringSimulation.js:30`.

The edge form allows `A → A`. During safety checking, the current vertex still has color zero, so its self-adjacency does not reject the candidate. A single self-looped vertex incorrectly yields three valid solutions with three colors.

**Fix:** Reject self-loop input with an explanation, or detect it in the solver and return an unsatisfiable result before search. Validate in both layers.

### B10 — Medium: Tree zoom-out can reach zero and negative scales

**Location:** `src/components/TreeVisualization.jsx:158`.

The minus button uses `Math.min(0.2, s - 0.2)`. The first click from 1 jumps to 0.2; subsequent clicks reach zero and then negative scales.

```js
// Correct lower clamp:
setScale(s => Math.max(0.2, s - 0.2));
```

**Fix:** Apply the lower clamp consistently to all zoom paths and verify repeated zoom clicks.

### B11 — Medium: Circular queue can discard a paused visible operation

**Location:** `src/pages/CircularQueuePage.jsx:107`, `src/pages/CircularQueuePage.jsx:123`.

The committed queue updates only when playback is stopped at the final step. Pausing partway through an enqueue enables another operation, which starts from the older `liveQueue`, discarding the in-progress result. The same can happen when stepping to a visible insertion state before the final step.

**Fix:** Establish one operation policy: block new operations until completion/cancellation, or commit/rollback explicitly when interrupting. Use the same policy for enqueue, dequeue, bulk enqueue, history, and reset.

### B12 — Medium: Rewinding does not rewind the model used for new operations

**Location:** `src/pages/StackPage.jsx:132`, `src/pages/QueuePage.jsx:129`, `src/pages/PriorityQueuePage.jsx:143`, `src/pages/LinkedListPage.jsx:198`, `src/pages/TreePage.jsx:136`.

These pages commit an operation's final state immediately but let users pause, step backward, or reset its display. A new operation then acts on the final committed model even if the visualization shows an earlier state. For example, reset a stack push to its initial empty display, then pop: the logical stack still contains the pushed value.

**Fix:** Define whether stepping is read-only replay or editable history. If replay is read-only, gate operation controls and label the replay state. If branching is supported, derive the next operation from the selected snapshot and discard later history. Keep a separate explicit Clear action.

### B13 — Medium: Graph edits leave algorithm steps stale; Kruskal misreports disconnected results

**Location:** `src/pages/GraphPage.jsx:103`, `src/pages/GraphPage.jsx:130`, `src/logic/graphInteractive.js:507`.

Adding nodes/edges does not invalidate prior algorithm steps. Playback can show distances or an MST for a previous topology. Separately, Kruskal always reports completion of an MST even when fewer than `V - 1` edges were selected; a three-node graph with one edge reports a completed MST of cost 1.

**Fix:** Invalidate/pause playback on topology changes and bind a run to an immutable graph version. After Kruskal, check connectivity and selected-edge count; report a minimum spanning forest or disconnected-graph result appropriately.

### B14 — Medium: Theme storage exceptions can prevent application startup

**Location:** `src/hooks/useTheme.jsx:6`, `src/hooks/useTheme.jsx:10`.

`localStorage.getItem` runs unguarded in the root provider initializer, and `setItem` runs unguarded in its effect. Browsers that deny storage access or fail writes can throw. No application error boundary is present.

**Fix:** Wrap storage reads/writes in `try/catch`, validate stored values against `light`/`dark`, and fall back to an in-memory theme. Add a recoverable route/application error boundary for unexpected render failures.

## 3. Missing Components & TODOs

### M1 — Medium: Six catalog entries are explicit placeholders

**Location:** `src/data/algorithms.js:1155`, `src/pages/AlgorithmPage.jsx:62`.

Fractional knapsack, job scheduling, Bellman-Ford, Floyd-Warshall, string matching, and Rabin-Karp show Coming Soon. Their generated code is a generic loop rather than a real implementation. No literal TODO/FIXME markers were found; incompleteness is expressed through `comingSoon`, generic fallbacks, and comments.

**Fix:** Keep availability explicit in catalog cards and counts. Implement each entry with an algorithm-specific input model, step generator, educational source, and boundary checks before marking it available. Do not count all 37 entries as working simulations.

### M2 — Medium: Displayed source code and line highlights do not match execution

**Location:** `src/data/algorithms.js:119`, `src/data/algorithms.js:379`, `src/data/algorithms.js:572`, `src/logic/simulations.js:985`, `src/logic/nQueensSimulation.js:1`, `src/components/CodeViewer.jsx:26`.

Confirmed examples:

- Bubble sort's Comparing step highlights line 5, the `// swap` comment, rather than the comparison.
- Quick sort's Pivot Chosen step highlights `arr[i] = arr[j]`.
- Heap sort's Heapifying step highlights a closing brace.
- N-Queens emits line 24 for a source snippet containing only 22 lines. Its simulation enumerates every solution row-by-row; the C++ snippet searches column-by-column and returns after the first solution.
- Merge sort simulates an iterative bottom-up algorithm but displays recursive top-down code.
- Linear Queue simulates a non-wrapping array with exhausted rear positions but displays a modulo-wrapping size-based queue.
- Priority Queue can switch to min mode while displaying max-only comparisons and `extractMax`.
- AVL's C++ source contains `// Left rotate and insert similar...`; the insertion implementation is absent.
- Tree and graph builders omit `line`, and their pages do not pass an active line to the viewer. Priority-queue steps also omit line metadata.

**Fix:** Choose the exact algorithm variant per page and align its source, event order, explanations, limits, and code mapping. Use named code anchors/event mappings instead of scattered numeric literals. Complete the AVL snippet. Check both mapping bounds and the meaning of highlighted statements; compilation alone will not detect this drift.

### M3 — Medium: Linked-list intermediate pointer behavior is only partially rendered

**Location:** `src/logic/linkedListInteractive.js:141`, `src/logic/linkedListInteractive.js:200`, `src/components/LinkedListVisualization.jsx:142`.

Insertion steps produce `customEdges`, `hiddenEdges`, and `nodeLayouts` for a floating new node and staged pointer changes, but the renderer ignores those fields and draws the ordinary chain immediately. Doubly linked insertion at an index omits explicit prev-link updates. Circular deletion reuses linear explanations such as setting the tail's next pointer to null; failed searches report reaching NULL despite the circular structure. The final arrays can be correct while the teaching sequence is wrong.

**Fix:** Render the supplied intermediate layouts/edges, add structure-specific pointer-update events, and terminate circular traversal on returning to HEAD. Add a dedicated backward traversal demonstration for doubly linked lists if retained in the feature description. Preserve final-array checks while adding checks for pointer transitions and explanations.

### M4 — Medium: Advertised tree behavior and search/counting visuals are missing

**Location:** `src/pages/TreePage.jsx:23`, `src/logic/treeInteractive.js:263`, `src/components/VisualizationBars.jsx:54`, `src/logic/simulations.js:1234`.

- Binary Tree is implemented by the BST insertion builder and uses BST source, rather than allowing arbitrary binary-tree structure.
- Tree Traversal advertises level-order traversal but offers only inorder, preorder, and postorder.
- Binary search generates left/mid/right markers that `VisualizationBars` does not display; it also inherits a sorting legend.
- Counting/radix steps describe changes to count/output arrays, but those arrays are absent from the step schema and UI. The input bars remain unchanged during output placements.

**Fix:** Implement the missing mode-specific controls/renderers or narrow the titles/descriptions to actual support. Show the automatically sorted binary-search input and bounds clearly. Include count, output, and temporary merge arrays in snapshots where needed.

### M5 — Medium: Complexity cards and operation statistics are misleading

**Location:** `src/data/algorithms.js:1113`, `src/data/algorithms.js:1131`, `src/data/algorithms.js:1137`, `src/data/algorithms.js:1150`, `src/logic/simulations.js:1119`, `src/components/StatsPanel.jsx:4`.

- Bubble sort advertises a linear best case but has no early-exit flag; sorted input still performs quadratic comparisons.
- Counting sort declares O(k) auxiliary space while allocating an O(n) output array in addition to O(k) counts.
- Circular-list insert/delete cards show O(1) without qualifying the traversal needed by the displayed head-only implementation.
- Dijkstra advertises heap-based complexity while the JS builder linearly scans unvisited vertices; BFS/DFS scan all edges for each visited vertex rather than using a prebuilt adjacency list. Visualization overhead adds further cost.
- Heap sort increments comparisons once per heapify call rather than once per actual value comparison. Counting/radix increment the comparison counter for frequency reads; insertion/shell report shifts as swaps.

**Fix:** State whether a card describes the textbook algorithm, the displayed implementation, or visualization overhead. Correct operation-specific bounds, define each metric, count real comparisons/writes/swaps separately, and use algorithm-appropriate labels. Add bubble-sort early termination if retaining a linear best-case claim.

### M6 — Medium: Parsing silently changes input and sometimes invents zeroes

**Location:** `src/pages/TreePage.jsx:106`, `src/pages/PriorityQueuePage.jsx:115`, `src/pages/LinkedListPage.jsx:30`, `src/pages/AlgorithmPage.jsx:90`, `src/pages/StackPage.jsx:116`.

`Number("") === 0`, so empty/whitespace or leading/trailing delimiter tokens can insert zeroes in the tree, priority-queue, and list parsers. Other forms use `parseInt`, which truncates decimal/scientific input. Several parsers silently discard invalid tokens or extra elements. Tree input has no node limit, and repeated linked-list operations bypass the initial 16-item parsing cap. The index field says Optional, but Insert at Index rejects an omitted index.

**Fix:** Tokenize and remove empty tokens before conversion; validate the complete input with an explicit integer/range/count contract. Reject invalid or excessive input rather than quietly dropping it. Enforce size limits inside operations/builders as well as forms. Either define a default insertion index or label it required.

### M7 — Medium: Step selection and automated quality gates are absent

**Location:** `src/components/ExecutionSteps.jsx:1`, `src/pages/CircularQueuePage.jsx:347`, `src/pages/QueuePage.jsx:300`, `src/pages/PriorityQueuePage.jsx:403`, `package.json:6`.

Several pages pass `onStepClick`, but `ExecutionSteps` never accepts or invokes it, so their intended step-jump feature does nothing. There are no repository test files, test/lint/typecheck scripts, or CI workflows. JavaScript has no shared type contract for the many incompatible step shapes.

**Fix:** Implement step selection as keyboard-operable buttons with `onStepClick`, or remove the unsupported prop. Add a minimal automated suite for the reproduced failures, algorithm invariants, route aliases, and playback state transitions. Add ESLint with React Hooks rules and gradual JSDoc/TypeScript checking; run build, checks, and dependency audit in CI.

### M8 — Medium/Low: Accessibility, responsive behavior, and documentation are incomplete

**Location:** `src/components/Sidebar.jsx:32`, `src/components/SearchBar.jsx:10`, `src/components/Footer.jsx:25`, `src/components/NQueensVisualization.jsx:39`, `src/components/CircularQueueVisualization.jsx:6`, `src/pages/Home.jsx:103`, `README.md`.

- The sidebar is hidden below `xl` with no compact navigation alternative on algorithm pages. Most icon-only playback/zoom/social controls lack explicit accessible names, several inputs rely on placeholders, category expanders omit `aria-expanded`, and graph editing is pointer-only.
- Reduced-motion preference only changes Home entrance transitions. Continuous badge/CSS animations and automatic previews continue.
- Fixed queue radii, a 400px tree control panel, a fixed-width two-stack row, and nonwrapping explanation text can overflow narrow screens. These are static layout risks; viewport behavior was not browser-tested.
- The README still calls six implemented sorting algorithms placeholders and omits newer editors. Its clone URL and subsequent `cd "DSA Visualizer"` directory name do not match the default clone directory.
- Footer social/contribution links target generic service homepages, and Documentation leads to the design showcase rather than usage documentation.

**Fix:** Provide mobile navigation, explicit labels/focus states, keyboard alternatives, and accessible status/progress output. Respect reduced motion for loops and automatic previews. Use responsive canvas scaling and wrapping, then verify small viewports and keyboard operation in a browser. Update the README, clone instructions, feature availability, genuine repository/profile links, and documentation destination.

## 4. Code Smells & Architecture

### A1 — Medium: Playback logic and step contracts are duplicated

**Location:** `src/pages/StackPage.jsx:20`, `src/pages/QueuePage.jsx:19`, `src/pages/CircularQueuePage.jsx:19`, `src/pages/PriorityQueuePage.jsx:19`, `src/pages/QueueUsingStacksPage.jsx:17`, `src/logic/*`.

Multiple copies of Playback, speed mapping, timers, reset behavior, parsing, and operation buttons have diverged. Some builders return arrays; others return `tree`, `color`, or stacks; `line`, `status`, success, and metrics are inconsistently present. These differences directly contribute to the playback and highlighting defects above.

**Fix:** Extract a shared playback hook/component with an explicit operation lifecycle and documented typed step variants. Keep algorithm-specific payloads separate from common timeline metadata. Centralize limits and validated parsers rather than copying implementations.

### A2 — Medium: Every route and language highlighter loads in one large bundle

**Location:** `src/App.jsx:1`, `src/components/CodeViewer.jsx:1`, `vite.config.js`.

Every page, including the design showcase, is eagerly imported. The full Prism highlighter is imported although only C++ and JavaScript are supported. The production build puts approximately 1.27 MB of minified JavaScript in one chunk.

**Fix:** Lazy-load route pages with `React.lazy`/`Suspense`, load the viewer on demand, and use a light highlighter build registering only the required languages/themes. Measure the resulting initial route payload. Splitting this work is preferable to just raising the chunk warning threshold.

### A3 — Medium: Timeline and solution panels render all records on every step

**Location:** `src/components/ExecutionSteps.jsx:8`, `src/pages/GraphColoringPage.jsx:326`, `src/components/NQueensVisualization.jsx:73`.

Scrollable panels still mount every execution step/solution. Each playback update remaps the timeline, so large backtracking histories create thousands of DOM elements and repeated reconciliation work.

**Fix:** Window/virtualize long lists, page solution results, memoize stable rows, and keep the selected step visible. Combine this with bounded generation; virtualization alone cannot fix the solver's memory growth.

### A4 — Low/Medium: Legacy fallback logic can hide missing implementations

**Location:** `src/logic/simulations.js:502`, `src/logic/simulations.js:1307`, `src/hooks/useSearchFilter.jsx`, `src/components/StepExplanation.jsx`, `src/pages/Home.jsx:36`.

Legacy structure simulations coexist with dedicated interactive builders. The generic fallback claims completion using manufactured metrics rather than an algorithm. `SearchFilterProvider` wraps the app, but Home owns separate local filter state and no component consumes `useSearchFilter`. `StepExplanation` is unused. Many page imports and helper constants are also unused.

**Fix:** Keep a single registry of algorithm capabilities/builders and route pages. Make unsupported simulation requests explicit instead of returning fabricated completion. Remove unused legacy paths and contexts after checking references, or wire the intended shared state into consumers.

### A5 — Medium: Styling contains ineffective utilities and global overrides

**Location:** `tailwind.config.js:7`, `src/components/SearchBar.jsx:5`, `src/components/AlgorithmCard.jsx:61`, `src/pages/DesignPage.jsx:22`, `src/styles/index.css:198`.

Classes such as `border-slate-350`, `text-slate-450`, `border-slate-850`, and `text-cyan-450` are not defined by the Tailwind theme. `dark:${bgDarkClass}` is assembled dynamically, so a required dark utility is generated only if the complete class happens to appear elsewhere. Global `input[type=...]` rules with many `!important` declarations override component choices. The design showcase also feeds markers in shapes its visualizers do not consume.

**Fix:** Use supported shades or define explicit tokens, map variant props to complete static classes, and scope input styling to shared component classes. Generate showcase examples from actual step fixtures so they demonstrate real component contracts.

### A6 — Medium: Tree layout and snapshot generation scale poorly

**Location:** `src/logic/treeInteractive.js:6`, `src/logic/treeInteractive.js:42`, `src/logic/treeInteractive.js:269`, `src/logic/treeInteractive.js:328`.

Each tree step clones/recomputes the entire layout; traversal does so even when structure is unchanged. Initial spacing grows exponentially with depth, making skewed BSTs excessively wide. Unbounded bulk insertion can create large histories and deep recursion. Heap node IDs incorporate value and array position, so a swap changes identity and is rendered as removal/insertion rather than movement.

**Fix:** Limit interactive model size, use a compact subtree-width layout, reuse immutable structural/layout snapshots when possible, and represent step changes as markers/deltas. Use stable per-node IDs through heap swaps, as the priority-queue implementation already does.

### A7 — Low/Medium: Hook ordering and animation cleanup need correction

**Location:** `src/pages/LinkedListPage.jsx:170`, `src/pages/TreePage.jsx:104`, `src/pages/Home.jsx:499`, `src/pages/Home.jsx:91`, `src/pages/NQueensPage.jsx:88`.

TreePage and LinkedListPage return for invalid algorithms before later `useCallback` hooks, violating unconditional hook ordering if validity changes in the same component instance. Home's AnimatedCounter never cancels its animation frame, so StrictMode starts overlapping loops and unmounted counters continue work until completion. Some state updater functions also call other state setters, making those updater functions impure and vulnerable to development replay.

**Fix:** Put all hooks before conditional returns, or split route validation from the stateful page. Store/cancel animation frame IDs in effect cleanup. Move related updates into a reducer or effect and keep state updater functions pure. Enforce these rules with linting.

### A8 — Low: Repository and package metadata mix build output with source

**Location:** `.gitignore:1`, `package.json:13`, `dist/`, `README.md`.

Only `node_modules` is ignored; generated `dist` assets are tracked alongside source. All development/build tooling is listed as production dependencies, `devDependencies` is empty, and no Node engine/package-manager expectation is documented. This makes source diffs, dependency classification, and environment reproduction less clear.

**Fix:** If deployment does not intentionally consume committed assets, ignore `dist` and remove generated files from tracking in a separate reviewed change. Move Vite/plugin/Tailwind/PostCSS/Autoprefixer to development dependencies while ensuring the deployment build installs them. Document a supported Node version and use `npm ci` for reproducible checks; add targeted ignores for generated logs and local-only settings/secrets as needed.

### A9 — Low: Source text and prototype implementations have drift

**Location:** `src/pages/Home.jsx:394`, `inspiration/bubble_sort_simulator.html:392`, `inspiration/selection_sort_simulator.html:194`, `inspiration/insertion_sort_simulator.html:193`.

The rotating badge contains literal `ΓÇó` mojibake in the UTF-8 source. The reference prototypes use different parsers and playback behavior from the application, leaving multiple versions of the same teaching material. In the bubble prototype, stepping back to a comparison recomputes counters through the selected step and then `applyStep` increments that comparison again.

**Fix:** Replace the corrupted badge separator with the intended character and standardize UTF-8 handling. Mark prototypes as archival references or consolidate them into fixtures rather than maintaining parallel engines. For prototype rewind, derive counters from snapshots or compute through the preceding step before applying an event.

### Recommended remediation order

1. Fix B1–B4: invalid Dijkstra endpoints, graph-coloring resource limits, numeric input contracts, and AVL final-state snapshots.
2. Update vulnerable dependency paths with compatible patches first and validate any necessary major migrations separately.
3. Fix aliases, zoom, graph validation/snapshots, and the shared playback operation policy.
4. Align code snippets, line mappings, explanations, visible temporary state, and complexity/metric semantics.
5. Add regression/route checks and CI, then address bundle size, list rendering, accessibility, responsive layouts, documentation, and repository cleanup.
