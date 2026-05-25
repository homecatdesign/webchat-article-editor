import test from "node:test";
import assert from "node:assert/strict";

import { isFloatingButtonVisible } from "../src/shared/floating-button-state.js";

test("floating button visibility is enabled only for literal true", () => {
  assert.equal(isFloatingButtonVisible(true), true);
  assert.equal(isFloatingButtonVisible(false), false);
  assert.equal(isFloatingButtonVisible(undefined), false);
  assert.equal(isFloatingButtonVisible("true"), false);
});
