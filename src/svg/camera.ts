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
/** Screen px kept clear around the content (less on phones, where every pixel counts). */
export const marginFor = (canvasWidth: number) => (canvasWidth < 560 ? 10 : 16);
/** Screen px the content must stay inside the current frame for the camera to hold still. */
export const HOLD_MARGIN = 12;

export function planCamera(b: Bounds, canvasW: number, canvasH: number, prev: CameraPlan | null): CameraPlan {
  const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
  const m = marginFor(canvasW);
  const fit = Math.min(MAX_ZOOM, (canvasW - 2 * m) / bw, (canvasH - 2 * m) / bh);
  const zoom = Math.max(MIN_ZOOM, Math.floor(fit / ZOOM_STEP + 1e-6) * ZOOM_STEP);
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
