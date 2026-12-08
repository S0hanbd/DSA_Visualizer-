import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHashSteps,
  hashMethods,
} from "../src/logic/hashingSimulation.js";

const finalTable = (method) => buildHashSteps(method).at(-1).table;

test("lecture examples end in the tables shown on the slides", () => {
  const _ = null;
  assert.deepEqual(finalTable("linear"), [19, _, 72, 43, 23, 135, 82, _, _, 99]);
  // 62 can never be placed by quadratic probing, as the lecture says.
  assert.deepEqual(finalTable("quadratic"), [36, 91, 42, 33, _, _, 16, 27, 18, _]);
  assert.equal(
    buildHashSteps("quadratic").filter((s) => s.event === "fail").length,
    1,
  );
  assert.deepEqual(finalTable("double"), [_, 34, _, _, 45, _, _, _, _, 20, _]);
  assert.deepEqual(finalTable("chaining"), [[24], [19], [32, 44, 56], [], [], []]);
});

test("hash functions give the lecture addresses", () => {
  const steps = buildHashSteps("functions");
  const by = (event) =>
    steps.filter((s) => s.event === event).map((s) => s.address);
  assert.deepEqual(by("division"), ["05", "68", "18"]);
  assert.deepEqual(by("midsquare"), ["72", "93", "99"]);
  assert.deepEqual(by("folding"), ["37", "19", "68"]);
});

test("every step highlights a line of its method's code", () => {
  for (const [method, config] of Object.entries(hashMethods))
    for (const step of buildHashSteps(method))
      if (!["start", "done", "check"].includes(step.event))
        assert.ok(
          config.code.includes(`// @${step.event}`),
          `${method}: ${step.event}`,
        );
});
