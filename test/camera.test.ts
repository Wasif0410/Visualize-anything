import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ZOOM, MIN_ZOOM, panCamera, planCamera, planPhoneCamera, READABLE_ZOOM, type Bounds } from "../src/svg/camera";

// The reference tour's scene canvas at a 1440x900 window.
const W = 804, H = 536;
// The desktop and phone canvases from layoutCheck.ts.
const DW = 617, DH = 381, PW = 352, PH = 286;
const box = (x0: number, y0: number, x1: number, y1: number): Bounds => ({ x0, y0, x1, y1 });

test("desktop canvases are framed exactly as before (the phone minimum is not used)", () => {
  const b = box(0, 0, 900, 500);
  assert.deepEqual(planCamera(b, DW, DH, null), planCamera(b, DW, DH, null, MIN_ZOOM));
  assert.equal(planCamera(box(0, 0, 10_000, 10_000), DW, DH, null).zoom, MIN_ZOOM);
});

test("a phone shows the whole diagram when it reads at 0.9x or better", () => {
  const small = box(0, 0, 300, 200);
  assert.deepEqual(planPhoneCamera(small, box(0, 0, 100, 100), PW, PH, null), planCamera(small, PW, PH, null));
});

test("a phone zooms in to the readable zoom on the step, centred on it", () => {
  const huge = box(0, 0, 3000, 1000);
  const focus = box(1000, 400, 1100, 500);
  const p = planPhoneCamera(huge, focus, PW, PH, null);
  assert.ok(p.zoom >= READABLE_ZOOM - 1e-6);
  assert.ok(Math.abs(p.x + p.w / 2 - 1050) < 1e-6);
  assert.ok(Math.abs(p.y + p.h / 2 - 450) < 1e-6);
});

test("a phone frame near the edge of the diagram stays inside it (with the margin)", () => {
  const huge = box(0, 0, 3000, 1000);
  const p = planPhoneCamera(huge, box(0, 0, 100, 100), PW, PH, null);
  assert.ok(p.x >= -10 / p.zoom - 1e-9);
  assert.ok(p.y >= -10 / p.zoom - 1e-9);
});

test("panCamera moves the frame and clamps it to the diagram", () => {
  const huge = box(0, 0, 3000, 1000);
  const p = planPhoneCamera(huge, box(1000, 400, 1100, 500), PW, PH, null);
  const right = panCamera(p, huge, 1e6, 0, PW);
  assert.ok(Math.abs(right.x + right.w - (3000 + 10 / p.zoom)) < 1e-6);
  const back = panCamera(p, huge, -1e6, 0, PW);
  assert.ok(Math.abs(back.x + 10 / p.zoom) < 1e-6);
  const nudged = panCamera(p, huge, 5, 0, PW);
  assert.ok(Math.abs(nudged.x - (p.x + 5)) < 1e-9);
});

test("a lone small model is capped at 1.6x, not blown up", () => {
  const p = planCamera(box(-60, -80, 60, 20), W, H, null);
  assert.equal(p.zoom, MAX_ZOOM);
});

test("the zoom fits with a 16 px margin and snaps down to 0.05 steps", () => {
  const b = box(0, 0, 700, 300);
  const p = planCamera(b, W, H, null);
  const exact = (W - 32) / 700; // 1.1028...
  assert.equal(p.zoom, 1.1);
  assert.ok(p.zoom <= exact);
  // Centred, and the content really fits inside the frame.
  assert.ok(Math.abs(p.x + p.w / 2 - 350) < 1e-6 && Math.abs(p.y + p.h / 2 - 150) < 1e-6);
  assert.ok(b.x0 >= p.x && b.x1 <= p.x + p.w && b.y0 >= p.y && b.y1 <= p.y + p.h);
  assert.ok(Math.abs(p.w * p.zoom - W) < 1e-6 && Math.abs(p.h * p.zoom - H) < 1e-6);
});

test("huge scenes stop zooming out at the minimum", () => {
  assert.equal(planCamera(box(0, 0, 10_000, 10_000), W, H, null).zoom, MIN_ZOOM);
});

test("the camera holds still when the next step's content still fits", () => {
  const first = planCamera(box(0, 0, 600, 300), W, H, null); // zoom 1.25, frame x -21.6 to 621.6
  // A little more content at the same zoom, still inside the frame: no move.
  assert.equal(planCamera(box(0, 0, 610, 300), W, H, first), first);
  // A little less content (would zoom in by under 10%): no move either.
  assert.equal(planCamera(box(20, 10, 590, 290), W, H, first), first);
});

test("the camera moves when the content no longer fits or drifts off centre", () => {
  const first = planCamera(box(0, 0, 600, 300), W, H, null);
  const grown = planCamera(box(0, 0, 1200, 300), W, H, first);
  assert.notEqual(grown, first);
  assert.ok(grown.zoom < first.zoom);
  const shifted = planCamera(box(150, 0, 750, 300), W, H, first); // same size, slid right past the drift limit
  assert.notEqual(shifted, first);
});

test("a held frame is never reused for a different canvas size", () => {
  const first = planCamera(box(0, 0, 600, 300), W, H, null);
  assert.notEqual(planCamera(box(0, 0, 600, 300), 640, 480, first), first);
});
