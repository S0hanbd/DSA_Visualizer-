// Traces for the hashing lecture: four collision methods and three hash functions.
// "// @name" in the code marks the line highlighted for a step's `event`.

const probingCode = (
  size,
  next,
  extra = "",
) => `const int M = ${size};   // -1 = empty box
${extra}
bool insert(int table[], int key) {
    int home = key % M;              // @hash
    for (int i = 0; i < M; i++) {
        int box = ${next};  // @probe
        if (table[box] == -1) {      // @check
            table[box] = key;        // @place
            return true;
        }
    }
    return false;                    // @fail
}`;

export const hashMethods = {
  linear: {
    label: "Linear probing",
    slug: "hashing-linear-probing",
    title: "Hashing: Linear Probing",
    idea: "If a box is full, try the very next box.",
    size: 10,
    keys: [43, 135, 72, 23, 99, 19, 82],
    code: probingCode(10, "(home + i) % M"),
  },
  quadratic: {
    label: "Quadratic probing",
    slug: "hashing-quadratic-probing",
    title: "Hashing: Quadratic Probing",
    idea: "If a box is full, jump 1, then 4, then 9 boxes away from the first one.",
    size: 10,
    keys: [42, 16, 91, 33, 18, 27, 36, 62],
    code: probingCode(10, "(home + i * i) % M"),
  },
  double: {
    label: "Double hashing",
    slug: "hashing-double-hashing",
    title: "Double Hashing",
    idea: "If a box is full, a second formula decides how far to jump.",
    size: 11,
    keys: [20, 34, 45],
    code: probingCode(
      11,
      "(home + i * h2(key)) % M",
      "int h2(int key) { return 8 - key % 8; }\n",
    ),
  },
  chaining: {
    label: "Chaining",
    slug: "hashing-chaining",
    title: "Hashing: Chaining",
    idea: "A box can hold a list. A new key joins the end of that box's list.",
    size: 6,
    keys: [24, 19, 32, 44, 56],
    code: `const int M = 6;
vector<int> table[M];   // one list per box

void insert(int key) {
    int box = key % M;          // @hash
    table[box].push_back(key);  // @place
}`,
  },
  functions: {
    label: "Hash functions",
    slug: "hash-functions",
    title: "Hash Functions",
    idea: "Three ways to turn a long number into a short address.",
    keys: [3205, 7148, 2345],
    code: `int division(int key) {
    return key % 97 + 1;                      // @division
}
int midsquare(int key) {
    long long square = 1LL * key * key;
    return square / 1000 % 100;               // @midsquare
}
int folding(int key) {
    return (key / 100 + key % 100) % 100;     // @folding
}`,
  },
};

const pad = (n) => String(n).padStart(2, "0");

export function buildHashSteps(method, keys = hashMethods[method].keys) {
  return method === "functions"
    ? functionSteps(keys)
    : tableSteps(method, keys);
}

function tableSteps(method, keys) {
  const size = hashMethods[method].size;
  const chaining = method === "chaining";
  const table = Array.from({ length: size }, () => (chaining ? [] : null));
  const steps = [];
  let collisions = 0;
  const placed = {}; // key position -> box
  let at = -1;
  const push = (event, status, explanation, extra = {}) =>
    steps.push({
      event,
      status,
      explanation,
      table: structuredClone(table),
      keyIndex: at,
      placed: { ...placed },
      collisions,
      tried: [],
      slot: null,
      calc: [],
      ...extra,
    });

  push(
    "start",
    "Ready",
    `The table has ${size} empty boxes, numbered 0 to ${size - 1}. A formula on each key decides which box it goes to.`,
  );

  keys.forEach((key, position) => {
    at = position;
    const home = key % size;
    const calc = [`h(${key}) = ${key} mod ${size} = ${home}`];
    push(
      "hash",
      "Find the box",
      `Next key: ${key}. Divide it by ${size}; the remainder is ${home}. So ${key} wants box ${home}.`,
      { calc, slot: home },
    );

    if (chaining) {
      const before = table[home].length;
      if (before) collisions++;
      table[home].push(key);
      placed[position] = home;
      push(
        "place",
        before ? "Collision: add to the list" : "Stored",
        before
          ? `Box ${home} already holds ${table[home].slice(0, -1).join(", ")}. Add ${key} to the end of that list.`
          : `Box ${home} is empty. Put ${key} there.`,
        { calc, slot: home },
      );
      return;
    }

    const jump = method === "double" ? 8 - (key % 8) : 1;
    const tried = [];
    for (let i = 0; i < size; i++) {
      const offset =
        method === "quadratic" ? i * i : method === "double" ? i * jump : i;
      const box = (home + offset) % size;
      let work = calc;
      if (i > 0) {
        const formula =
          method === "quadratic"
            ? `(${home} + ${i}²) mod ${size} = ${box}`
            : method === "double"
              ? `(${home} + ${i} × ${jump}) mod ${size} = ${box}`
              : `(${home} + ${i}) mod ${size} = ${box}`;
        work = [
          ...calc,
          ...(method === "double"
            ? [`h2(${key}) = 8 − (${key} mod 8) = ${jump}`]
            : []),
          `Try ${i}: ${formula}`,
        ];
        push(
          "probe",
          `Try ${i}`,
          method === "quadratic"
            ? `Go ${i} × ${i} = ${offset} boxes past box ${home}. That is box ${box}.`
            : method === "double"
              ? `The second formula says jump ${jump}. ${i} jump${i > 1 ? "s" : ""} from box ${home} lands on box ${box}.`
              : `Try the next one: box ${box}.`,
          { calc: work, slot: box, tried: [...tried] },
        );
      }
      if (table[box] === null) {
        table[box] = key;
        placed[position] = box;
        push("place", "Stored", `Box ${box} is empty. Put ${key} there.`, {
          calc: work,
          slot: box,
          tried: [...tried],
        });
        return;
      }
      collisions++;
      tried.push(box);
      push(
        "check",
        "Collision",
        `Box ${box} is full: it holds ${table[box]}. This is called a collision.`,
        { calc: work, slot: box, tried: [...tried] },
      );
    }
    push(
      "fail",
      "No box found",
      method === "quadratic"
        ? `${key} cannot be stored. The jumps keep landing on the same full boxes, even though some boxes are empty. This is the weakness of quadratic probing.`
        : `${key} cannot be stored: every box it can reach is full.`,
      { calc, tried },
    );
  });

  at = keys.length;
  const stored = Object.keys(placed).length;
  push(
    "done",
    "Finished",
    `Stored ${stored} of ${keys.length} keys, with ${collisions} collision${collisions === 1 ? "" : "s"}.`,
  );
  return steps;
}

// Each lane is a row of labelled boxes; `on` lists the highlighted positions.
function functionSteps(keys) {
  const steps = [];
  keys.forEach((key, position) => {
    const square = String(key * key).padStart(5, "0");
    const first = Math.floor(key / 100);
    const last = key % 100;
    const sum = first + last;
    const base = { keyIndex: position, key };
    const add = (event, status, explanation, calc, lanes, address) =>
      steps.push({
        ...base,
        event,
        status,
        explanation,
        calc,
        lanes,
        address,
      });

    add(
      "division",
      "Division method",
      `Divide ${key} by 97, a prime number. Keep the remainder ${key % 97}, then add 1 because addresses start at 1.`,
      [`H(${key}) = (${key} mod 97) + 1 = ${key % 97} + 1`],
      [{ label: "Key", cells: [...String(key)], on: [] }],
      pad((key % 97) + 1),
    );
    const middle = [square.length - 5, square.length - 4];
    add(
      "midsquare",
      "Midsquare method",
      `Multiply ${key} by itself. Then keep only the 4th and 5th digits, counting from the right.`,
      [`${key} × ${key} = ${key * key}`],
      [{ label: "Key squared", cells: [...square], on: middle }],
      middle.map((i) => square[i]).join(""),
    );
    add(
      "folding",
      "Folding method",
      sum > 99
        ? `Cut ${key} into two parts and add them. The sum is ${sum}; drop the leading 1.`
        : `Cut ${key} into two parts and add them.`,
      [`${pad(first)} + ${pad(last)} = ${sum}`],
      [{ label: "Two parts", cells: [pad(first), pad(last)], on: [0, 1] }],
      pad(sum % 100),
    );
  });
  return steps;
}
