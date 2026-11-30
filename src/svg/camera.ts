/**
 * Camera framing, matching the reference tour (Designed to Scale by Dilum Sanjaya):
 * - Fit everything shown, with a 16 px margin, never closer than 1.6x.
 * - Snap the zoom DOWN to steps of 0.05, so it moves in clear steps instead of drifting.
 * - Hold still between steps: if the zoom stays the same (or would grow by less than ~10%),
 *   and the new content still fits inside the current frame (12 px margin) without its
 *   centre drifting far, keep the current frame. Models keep their size from step to step
 *   and the view only moves when it has to.
 * Pure, so it is unit-tested (test/camera.test.ts).
 */

export interface Bounds { x0: number; y0: number; x1: number; y1: number }

/** What the camera shows, in scene units, at `zoom` screen px per scene unit. */
export interface CameraPlan { zoom: number; x: number; y: number; w: number; h: number }

export const MAX_ZOOM = 1.6;
export const MIN_ZOOM = 0.3;
export const ZOOM_STEP = 0.05;
/** Canvases narrower than this are phones: they zoom in on the step and pan, instead of fitting everything. */
export const PHONE_WIDTH = 560;
export const isPhone = (w: number) => w < PHONE_WIDTH;
/**
 * The zoom a phone label needs: 0.9 × 10.5 px (the smallest label font) is about 9.5 px on screen,
 * the least we accept for text a reader must read on a phone.
 */
export const READABLE_ZOOM = 0.9;
/** Screen px kept clear around the content (less on phones, where every pixel counts). */
export const marginFor = (canvasWidth: number) => (isPhone(canvasWidth) ? 10 : 16);
/** Screen px the content must stay inside the current frame for the camera to hold still. */
export const HOLD_MARGIN = 12;

export function planCamera(b: Bounds, canvasW: number, canvasH: number, prev: CameraPlan | null, minZoom = MIN_ZOOM): CameraPlan {
  const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
  const m = marginFor(canvasW);
  const fit = Math.min(MAX_ZOOM, (canvasW - 2 * m) / bw, (canvasH - 2 * m) / bh);
  const zoom = Math.max(minZoom, Math.floor(fit / ZOOM_STEP + 1e-6) * ZOOM_STEP);
  const centred: CameraPlan = {
    zoom,
    x: b.x0 - (canvasW - bw * zoom) / 2 / zoom,
    y: b.y0 - (canvasH - bh * zoom) / 2 / zoom,
    w: canvasW / zoom,
    h: canvasH / zoom,
  };

  // Hold the previous frame when nothing forces a move (only for the same canvas size).
  if (prev && Math.abs(prev.w * prev.zoom - canvasW) < 0.5 && Math.abs(prev.h * prev.zoom - canvasH) < 0.5) {
    const same = Math.abs(prev.zoom - zoom) < 1e-6;
    const slightlyWider = prev.zoom < zoom && prev.zoom >= zoom * 0.9;
    if (same || slightlyWider) {
      const hm = HOLD_MARGIN / prev.zoom;
      const fits = b.x0 >= prev.x + hm && b.y0 >= prev.y + hm && b.x1 <= prev.x + prev.w - hm && b.y1 <= prev.y + prev.h - hm;
      const driftX = Math.abs((b.x0 + b.x1) / 2 - (prev.x + prev.w / 2)) / prev.w;
      const driftY = Math.abs((b.y0 + b.y1) / 2 - (prev.y + prev.h / 2)) / prev.h;
      const limit = same ? 0.12 : 0.18;
      if (fits && driftX < limit && driftY < limit) return prev;
    }
  }
  return centred;
}

/**
 * Keep a frame inside the box where possible: on each axis, a frame bigger than the box is centred
 * on it, a smaller one is held so it never shows more than a margin of empty space past the box.
 * Returns the same object when nothing moved.
 */
function clampToBox(p: CameraPlan, box: Bounds, canvasW: number): CameraPlan {
  const bw = Math.max(1, box.x1 - box.x0), bh = Math.max(1, box.y1 - box.y0);
  const pad = marginFor(canvasW) / p.zoom;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const x = p.w >= bw ? box.x0 + bw / 2 - p.w / 2 : clamp(p.x, box.x0 - pad, box.x1 + pad - p.w);
  const y = p.h >= bh ? box.y0 + bh / 2 - p.h / 2 : clamp(p.y, box.y0 - pad, box.y1 + pad - p.h);
  if (Math.abs(x - p.x) < 1e-9 && Math.abs(y - p.y) < 1e-9) return p;
  return { ...p, x, y };
}

/**
 * The frame for a phone. If the whole diagram can be shown at a readable size, show it (as on desktop).
 * Otherwise zoom in to READABLE_ZOOM on the step's focus, kept inside the diagram where possible.
 */
export function planPhoneCamera(box: Bounds, focus: Bounds, canvasW: number, canvasH: number, prev: CameraPlan | null): CameraPlan {
  const whole = planCamera(box, canvasW, canvasH, prev);
  if (whole.zoom >= READABLE_ZOOM - 1e-6) return whole;
  const p = planCamera(focus, canvasW, canvasH, prev, READABLE_ZOOM);
  return clampToBox(p, box, canvasW);
}

/** Shift a phone frame by dx, dy scene units (a swipe), staying inside the diagram where possible. */
export function panCamera(p: CameraPlan, box: Bounds, dx: number, dy: number, canvasW: number): CameraPlan {
  return clampToBox({ ...p, x: p.x + dx, y: p.y + dy }, box, canvasW);
}
