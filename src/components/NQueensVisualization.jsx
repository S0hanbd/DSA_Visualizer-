import BoardView from "./sim/BoardView.jsx";
import Legend from "./sim/Legend.jsx";

const TESTING = ["Row Check", "Checking", "Conflict", "Safe"];
const LEGEND = [
  { mark: "looking", label: "Square being tested" },
  { mark: "changing", label: "Queen placed or removed" },
  { mark: "done", label: "Queen in a solution" },
  { mark: "crossed", label: "Attacked" },
  { mark: "ring", label: "Current row" },
];

const key = (p) => (p ? [`${p[0]},${p[1]}`] : []);

function queenMarks({ board, markers = {}, status }) {
  const N = board.length;
  const idle = ["Start", "Done", "Solved"].includes(status);
  // Current row: the one being worked on, else the first empty row.
  const row =
    markers.checking?.[0] ??
    markers.placed?.[0] ??
    markers.backtracking?.[0] ??
    board.filter((c) => c >= 0).length;
  const rowKeys = (r) => Array.from({ length: N }, (_, c) => `${r},${c}`);
  const crossed = [];
  if (TESTING.includes(status))
    for (let c = 0; c < N; c++)
      for (let r = 0; r < row; r++)
        if (board[r] === c || Math.abs(board[r] - c) === row - r) {
          crossed.push(`${row},${c}`);
          break;
        }
  return {
    looking: key(markers.checking),
    changing: key(markers.placed ?? markers.backtracking),
    done: status === "Solved" ? board.map((c, r) => `${r},${c}`) : [],
    crossed,
    ring: idle || row >= N ? [] : rowKeys(row),
    dimmed: idle
      ? []
      : Array.from({ length: N }, (_, r) => (r > row ? rowKeys(r) : [])).flat(),
  };
}

/** Board for one search step, or for a stored solution when `solution` is given. */
export default function NQueensVisualization({ step, solution }) {
  const board = solution ?? step.board;
  const N = board.length;
  const marks = solution
    ? { done: board.map((c, r) => `${r},${c}`) }
    : queenMarks(step);
  const removed = solution ? undefined : key(step.markers?.backtracking)[0];
  return (
    <section className="neo-panel p-5">
      <h2 className="text-2xl font-black">
        {N} by {N} board
      </h2>
      <div className="mt-4 flex flex-col items-center">
        <BoardView
          size={N}
          caption={solution ? "Solution board" : "N-Queens board"}
          marks={marks}
          cells={(r, c) => ({
            piece:
              board[r] === c || `${r},${c}` === removed ? "queen" : undefined,
          })}
        />
        <Legend entries={LEGEND} />
      </div>
    </section>
  );
}
