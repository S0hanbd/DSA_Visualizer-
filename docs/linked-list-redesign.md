# Linked list redesign and animation

Implemented against `Linked_List_Redesign_and_Animation_Specification.md` for the existing singly, doubly, and singly circular routes.

## Contracts established from the source

- Values remain integers from 0 to 9999. Sixteen nodes is a visualizer limit, not a linked-list property.
- Insert supports head, tail, and zero-based index 0 through n. Delete and search select the first reachable matching value. Backward traversal is supported only by the doubly linked list.
- HEAD and TAIL are maintained. Doubly linked tail insertion uses TAIL directly, matching the existing interactive builder. Singly and circular tail insertion traverse to the predecessor. Their complexity notes reflect that choice, even though TAIL is available.
- The existing playback reducer remains the commit boundary: a pending operation commits once when its final snapshot is selected. Restart, history navigation, and replay do not execute mutations. Cancellation restores the committed list.

## Implementation

`src/logic/linkedListTrace.js` records complete node/reference snapshots. Node IDs survive edits and equal values; references contain IDs, not values or indexes. Steps include an operation ID, step ID, variables, changed reference, original indexes, source statement, explanation, and result. Allocation, each assignment, release, size changes, and layout settlement are separate events. The selected C++ operation and full class come from the same source generator.

The original array-only list traces could not represent partial reference assignments faithfully. The new trace layer preserves supported operation results and uses the displayed C++ assignment order. Differential tests compare final values with the existing builders. The sound shared playback reducer was retained.

`src/hooks/useLinkedListPlayback.js` uses a single animation clock for movement and reading time. At 1×, each step provides 400ms of visual travel followed by 1200ms of reading time. Speed scales both; Pause freezes both. Previous/Next select inspectable snapshots immediately. Reduced motion skips visual interpolation while retaining the same steps and reading time. The selected list speed survives navigation through session storage when storage is available.

`src/components/LinkedListVisualization.jsx` draws every state in one SVG coordinate system. Nodes, actual ports, edges, endpoints, and variables use the same interpolated positions on every frame. A previous reference is dashed and labeled. New nodes are detached until connected; bypassed targets remain visible until release. Circular return edges include the self-loop case. The responsive layout in `src/logic/linkedListLayout.js` keeps readable node sizes and continues traversal order on the next row instead of requiring horizontal scrolling. NEXT/PREV connectors follow row changes; only actual circular return references use the outer return route.

`LinkedListWorkspace` reuses Sidebar, PlaybackBar, CodeViewer, ExecutionSteps, the existing theme, and shared control classes. The form is contextual; selected operations replace its emphasis during execution/review. Following the latest layout request, code, history, list editing, and theory toggle independently and can all remain open together. Code appears beside the simulation at desktop widths (1100px and above), with a sticky, height-bounded sidebar; on smaller screens it stacks below. Long statements wrap within the code pane. The code pane also shows the selected operation before playback starts. Replace, Clear, Undo list edit, Restart playback, and Cancel have distinct behavior. A small shared navbar wrapping change prevents overflow with larger text.

## Verification

- `npm run check`: lint, TypeScript checks, all 49 unit tests, and production build.
- The five new trace tests include 884 generated cases across all variants and sizes 0–16. They check final topology, original-input preservation, every single-reference assignment, empty/single-node cases, duplicate identity, circular termination, bounds, and exactly-once commit/replay/cancellation.
- Two layout unit tests check wrapping, bounds, port attachment, and traversal along NEXT, PREV, NULL, and circular routes at multiple canvas widths.
- Linked-list browser checks cover contextual forms, first-match deletion, code/history synchronization, Undo, full capacity, actual pause/resume, reference origins attached during intermediate motion, replay, keyboard stepping, and reduced motion.
- All four supporting tools are checked open simultaneously. Full 16-node lists are checked for page/canvas/code overflow at 1440, 1280, 1024, 768, 390, and 320px, with stable node identities across resizes and desktop/sidebar versus mobile/stacked positioning.
- Layouts captured at 1440, 1024, 768, and 390px for every variant. Larger root text (24px) was checked for page overflow. This is an enlarged-text check, not a claim that every browser zoom level was exercised.
- Axe WCAG 2 A/AA checks cover the list workspace and all four supporting panels in light and dark themes.
- The existing sorting/searching browser suite was run as a regression check for the shared transport and navbar. The two existing smoke tests with linked-list assumptions were updated for the contextual controls and selected-operation complexity.

Browser verification uses installed Chromium. Desktop and mobile screenshots were visually reviewed. Firefox, Safari, physical touch devices, and usability studies with learners were not exercised. Screenshot artifacts are under `test-results/linked-list-*.png`.
