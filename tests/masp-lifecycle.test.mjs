import assert from "node:assert/strict";
import test from "node:test";

import { maspStages, nextMaspStage } from "../node_modules/.cache/namada-tests/masp-lifecycle.js";

test("covers the complete educational shielded-note lifecycle", () => {
  assert.deepEqual(maspStages.map(({ id }) => id), ["create", "commit", "prove", "verify", "receive"]);
  assert.ok(maspStages.every((stage) => stage.simplified && stage.advanced && stage.privateData && stage.networkChecks));
});

test("step navigation clamps at both ends", () => {
  assert.equal(nextMaspStage(0, -1), 0);
  assert.equal(nextMaspStage(0, 1), 1);
  assert.equal(nextMaspStage(maspStages.length - 1, 1), maspStages.length - 1);
});
