// Offline tests — no browser needed. Run: npm test
import assert from "node:assert/strict";
import { flowAngle, wrap, mix } from "../flux.js";
import { PRESETS } from "../presets.js";

assert.ok(Number.isFinite(flowAngle(10, 20, 1.5)), "field is finite");
assert.ok(Number.isFinite(flowAngle(-400, 9000, 99)), "field is finite far away");
assert.equal(wrap(-1, 100), 99);
assert.equal(wrap(101, 100), 1);
assert.equal(mix(0, 10, 0.5), 5);
assert.ok(PRESETS.length >= 6, "ships presets");
for (const p of PRESETS) {
  assert.ok(p.name && p.hues.length >= 3 && p.speed > 0, `preset ${p.name} valid`);
}

console.log(`✅ smoke passed: field math, wrap/mix, ${PRESETS.length} presets`);
