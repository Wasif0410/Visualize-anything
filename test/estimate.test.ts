import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
// @ts-expect-error: plain .mjs script without types
import { countLines, factor, PLANS } from "../scripts/estimate.mjs";

test("estimate: cost grows slowly with size, is capped, and overview costs less", () => {
  assert.equal(factor(100, "technical"), 1);
  assert.equal(factor(50, "technical"), 1); // never below the measured run
  // The measured portfolio run: 3,009 lines cost 1.47× and took 1.8× as long as ShopFast.
  assert.ok(Math.abs(factor(3009, "technical") - 1.47) < 0.1);
  assert.ok(Math.abs(factor(3009, "technical", "time") - 1.8) < 0.1);
  assert.equal(factor(1e12, "technical", "time"), 3);
  assert.ok(factor(6400, "overview") < factor(6400, "technical"));
});

test("estimate: every plan names a planner and a writer model the Agent tool accepts", () => {
  for (const p of PLANS) for (const m of [p.planner, p.writers]) assert.ok(["opus", "sonnet", "haiku"].includes(m), `${p.id}: ${m}`);
  assert.equal(PLANS[0].id, "balanced");
});

test("estimate: counts source lines and skips dependencies", () => {
  const { lines, files } = countLines(join(import.meta.dirname, "..", "src", "lib"));
  assert.ok(lines > 0 && files > 0);
});
