import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ZOOM, MIN_ZOOM, planCamera, type Bounds } from "../src/svg/camera";

// The reference tour's scene canvas at a 1440x900 window.
const W = 804, H = 536;
const box = (x0: number, y0: number, x1: number, y1: number): Bounds => ({ x0, y0, x1, y1 });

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
