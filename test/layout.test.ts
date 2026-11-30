import { test } from "node:test";
import assert from "node:assert/strict";
import { arrange } from "../src/lib/arrange";
import { checkScene, segmentHits, stepsOf } from "../src/svg/layoutCheck";
import { lesson as staging } from "./fixtures/lessons/staging";
import { lesson as dataLayer } from "./fixtures/lessons/data-layer";

const square = { x0: 0, y0: 0, x1: 2, y1: 2 };

test("a link through a model is caught; one passing beside it is not", () => {
  assert.equal(segmentHits({ x: -1, y: 1 }, { x: 3, y: 1 }, square), true);
  assert.equal(segmentHits({ x: -1, y: 3 }, { x: 3, y: 3 }, square), false);
  assert.equal(segmentHits({ x: 1, y: -2 }, { x: 1, y: -0.5 }, square), false); // stops short
});

test("labels no longer pile on each other in the staging sample (badges and link labels dodge them)", () => {
  const l = arrange(staging);
  const { problems } = checkScene(l, stepsOf(l));
  assert.deepEqual(problems.filter((p) => p.text.includes("overlap")), []);
});

test("a canvas too small for the diagram is reported as cut off, as an error on desktop", () => {
  const l = arrange(dataLayer);
  const tiny = { desktop: { w: 200, h: 140 }, phone: { w: 200, h: 140 } };
  const { problems } = checkScene(l, stepsOf(l), tiny);
  const cut = problems.filter((p) => p.text.startsWith("cut off"));
  assert.ok(cut.some((p) => p.size === "desktop" && p.error));
  // Phones zoom in and pan, so a diagram bigger than the phone screen is not reported as cut off.
  assert.ok(!cut.some((p) => p.size === "phone"));
});

test("at the phone size the labels stay readable (at least 9px) in the samples", () => {
  const l = arrange(dataLayer);
  const { problems } = checkScene(l, stepsOf(l));
  assert.deepEqual(problems.filter((p) => p.size === "phone" && p.error), []);
});

test("at the real desktop size the sample fits", () => {
  const l = arrange(dataLayer);
  const { problems } = checkScene(l, stepsOf(l));
  assert.deepEqual(problems.filter((p) => p.error), []);
});
