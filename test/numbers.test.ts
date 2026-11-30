import { test } from "node:test";
import assert from "node:assert/strict";
import { checkArithmetic, numbersIn } from "../src/lib/numbers";

test("correct sums in lesson style pass, words between the numbers ignored", () => {
  for (const ok of [
    "10,000 users × 10% active = 1,000 requests a second.",
    "Half busy means twice as long: 1 / (1 − 0.5) = 2×.",
    "1,000 requests a second × 0.2 s = 200 misses. 200 × 51 queries = 10,200 queries.",
    "50 queries × 4 ms = 0.2 s per reload.",
    "One in six: 1 / (1 − 0.85) = 6.7× slower.",
    "Database load = requests × (1 − hit rate).",
    "Total: 40 × 2 + 4 × 20 = 80 + 80 = 160 queries.",
    "200 × 51 queries = about 10,000 queries.",
    "Each retry waits 2× longer: 3 × 2 = 6 seconds.",
  ]) assert.deepEqual(checkArithmetic(ok), [], ok);
});

test("a sum that doesn't add up is caught", () => {
  const p = checkArithmetic("Working: 50 price queries × 4 ms = 2,000 ms per reload.");
  assert.equal(p.length, 1);
  assert.equal(p[0].got, 200);
  assert.equal(p[0].expected, 2000);
  assert.equal(checkArithmetic("At 10,000 users that is 10,000 × 5% = 50 requests.").length, 1);
});

test("code, versions and numbers glued to words are never read as sums", () => {
  for (const skip of [
    "The query is `SELECT * FROM t WHERE id = 1042`.",
    "p99 latency = 200 ms.",
    "The 3rd retry × 2 = 7 seconds of waiting.",
    "Roughly 10k users × 10% = 1,000 requests.",
  ]) assert.deepEqual(checkArithmetic(skip), [], skip);
});

test("numbersIn reads quantities and skips code and line references", () => {
  assert.deepEqual(numbersIn("1,250 users, 99.5% uptime, `v2.3`, lines 14–18").map((n) => n.v), [1250, 0.995]);
});
