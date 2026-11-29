export function buildNQueensSteps(N) {
  if (![4, 5, 6].includes(N)) throw new Error("Choose board size 4, 5 or 6.");
  const steps = [];
  // board[row] = col means there is a queen at (row, col)
  const board = Array(N).fill(-1);
  const solutions = [];

  const EVENTS = {
    Start: "start",
    "Row Check": "row",
    Checking: "compare",
    Conflict: "conflict",
    Safe: "safe",
    Placing: "assign",
    Solved: "solution",
    Backtracking: "backtrack",
    Done: "complete",
  };
  const addStep = (status, explanation, line, markers) => {
    steps.push({
      event: EVENTS[status],
      board: [...board],
      solutions: [...solutions], // snapshot of all found solutions so far
      status,
      explanation,
      line,
      markers,
    });
  };

  const isSafe = (row, col) => {
    addStep("Checking", `Row ${row + 1}, column ${col + 1}: is it safe?`, 2, {
      checking: [row, col],
    });

    // Check previous rows
    for (let r = 0; r < row; r++) {
      const c = board[r];
      if (c === col) {
        addStep(
          "Conflict",
          `Row ${row + 1}, column ${col + 1}: the queen in row ${r + 1} is in the same column.`,
          3,
          { checking: [row, col], attacking: [r, c, row, col] },
        );
        return false;
      }
      if (c === col - (row - r)) {
        addStep(
          "Conflict",
          `Row ${row + 1}, column ${col + 1}: the queen in row ${r + 1} attacks along the diagonal.`,
          5,
          { checking: [row, col], attacking: [r, c, row, col] },
        );
        return false;
      }
      if (c === col + (row - r)) {
        addStep(
          "Conflict",
          `Row ${row + 1}, column ${col + 1}: the queen in row ${r + 1} attacks along the diagonal.`,
          7,
          { checking: [row, col], attacking: [r, c, row, col] },
        );
        return false;
      }
    }

    addStep("Safe", `Row ${row + 1}, column ${col + 1} is safe.`, 9, {
      checking: [row, col],
    });
    return true;
  };

  const solveNQueensUtil = (row) => {
    if (row >= N) {
      solutions.push([...board]);
      addStep(
        "Solved",
        `Solution ${solutions.length} found. All ${N} queens are placed.`,
        12,
        {},
      );
      return;
    }

    addStep("Row Check", `Row ${row + 1}: look for a safe column.`, 16, {});

    for (let col = 0; col < N; col++) {
      if (isSafe(row, col)) {
        board[row] = col;
        addStep(
          "Placing",
          `Place a queen at row ${row + 1}, column ${col + 1}.`,
          18,
          {
            placed: [row, col],
          },
        );

        solveNQueensUtil(row + 1);

        board[row] = -1;
        addStep(
          "Backtracking",
          `Remove the queen at row ${row + 1}, column ${col + 1} and try its next column.`,
          20,
          { backtracking: [row, col] },
        );
      }
    }

    if (row > 0) {
      addStep(
        "Backtracking",
        `Row ${row + 1}: every column is attacked. Go back to row ${row}.`,
        22,
        {},
      );
    }
  };

  addStep(
    "Start",
    `Place ${N} queens on a ${N} by ${N} board so none attack each other.`,
    11,
    {},
  );
  solveNQueensUtil(0);

  addStep(
    "Done",
    `Done. ${solutions.length} solutions on the ${N} by ${N} board.`,
    24,
    {},
  );

  return steps;
}
