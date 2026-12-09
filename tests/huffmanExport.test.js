import test from "node:test";
import assert from "node:assert/strict";
import { STEP_MS, frameAt } from "../src/logic/huffmanExport.js";

test("video time maps to a step and how far its nodes have glided", () => {
  assert.deepEqual(frameAt(0, 5), { index: 0, t: 0 });
  assert.equal(frameAt(2 * STEP_MS, 5).index, 2);
  assert.equal(frameAt(2 * STEP_MS, 5).t, 0);
  assert.equal(frameAt(3 * STEP_MS - 1, 5).t, 1);
  // Past the end it holds the last step, fully settled.
  assert.deepEqual(frameAt(99 * STEP_MS, 5), { index: 4, t: 1 });
});
