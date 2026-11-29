import test from "node:test";
import assert from "node:assert/strict";
import {
  multiplierToDelay,
  shouldHandleKey,
  speedToMultiplier,
} from "../src/components/sim/stepControllerLogic.js";

test("multiplier and delay round-trip for both base delays", () => {
  for (const base of [600, 1600])
    for (const m of [0.5, 1, 2, 4])
      assert.equal(speedToMultiplier(multiplierToDelay(m, base), base), m);
  assert.equal(multiplierToDelay(2, 1600), 800);
  assert.equal(speedToMultiplier(500, 600), 1);
});

test("shouldHandleKey ignores form fields and modifiers", () => {
  const k = (key, tagName = "DIV", extra = {}) => ({
    key,
    target: { tagName },
    ...extra,
  });
  assert.equal(shouldHandleKey(k(" ")), true);
  assert.equal(shouldHandleKey(k("Home")), true);
  assert.equal(shouldHandleKey(k("End")), true);
  assert.equal(shouldHandleKey(k("End", "INPUT")), false);
  assert.equal(shouldHandleKey(k("a")), false);
  for (const tag of ["INPUT", "TEXTAREA", "SELECT"])
    assert.equal(shouldHandleKey(k("ArrowLeft", tag)), false);
  assert.equal(
    shouldHandleKey({
      key: "ArrowLeft",
      target: { tagName: "DIV", isContentEditable: true },
    }),
    false,
  );
  assert.equal(shouldHandleKey(k(" ", "BUTTON")), false);
  assert.equal(shouldHandleKey(k("ArrowRight", "BUTTON")), true);
  assert.equal(
    shouldHandleKey(k("ArrowRight", "DIV", { ctrlKey: true })),
    false,
  );
});
