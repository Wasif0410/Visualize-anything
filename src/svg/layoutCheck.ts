import type { Lesson } from "../types";
import { viewAt } from "../lib/lessonState";
import { footprint } from "../lib/modelKind";
import { routeLesson } from "./route";
import { marginFor, MIN_ZOOM, planCamera, planPhoneCamera, type CameraPlan } from "./camera";
import { edgeArrows, EDGE_FONT, layoutScene, NODE_FONT, type Rect, type SceneState } from "./layout";

/**
 * Layout checks for a scene, step by step, using the same pure code the browser draws from
 * (layout.ts, route.ts, camera.ts). No DOM, no screenshots: `npm run layout` runs it over every
 * lesson in about a second. Problems found:
 * - a link drawn through a model it doesn't connect (error)
 * - two labels on top of each other (error)
 * - desktop: a step that doesn't fit the canvas, so part of it is cut off (error)
 * - desktop: labels shrinking smaller than in any of the template's samples, because a step shows too much (warning)
 * - phone: labels smaller than MIN_PHONE_TEXT px at the zoom the phone camera chooses (error)
 * - phone: steps whose focus is bigger than the screen at readable size, so readers swipe (counted, not listed)
 * Phones do not fit the whole diagram: they zoom in on the step and pan, so a diagram larger than
 * the phone screen is not a problem by itself.
 */

/** The scene canvas (px) in a 1280×800 desktop window and on a 390×844 phone, measured in the app. */
export const CANVAS = { desktop: { w: 617, h: 381 }, phone: { w: 352, h: 286 } };
export type Size = keyof typeof CANVAS;

/** Desktop label text (screen px) below which a step is flagged. The samples go down to about 4.2px. */
export const MIN_DESKTOP_TEXT = 4.2;
/**
 * Phone label text (screen px) below which a step is an error. 9px is the smallest size a phone
 * reader can read comfortably; READABLE_ZOOM (camera.ts) is chosen so the smallest label is at least this.
 */
export const MIN_PHONE_TEXT = 9;

export interface StepInput { state: SceneState; fresh: Set<string> }
export interface Problem { step: number; size: Size | "-"; text: string; error: boolean }

/** The state and the newly shown ids at every step, the way LessonView builds them. */
export function stepsOf(lesson: Lesson): StepInput[] {
  let prev = new Set<string>();
  return lesson.steps.map((_, i) => {
    const state = viewAt(lesson, i);
    const fresh = new Set([...state.visible].filter((id) => !prev.has(id)));
    prev = state.visible;
    return { state, fresh };
  });
}

const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** Does the segment p→q pass through the rectangle? Liang–Barsky clipping. */
export function segmentHits(p: { x: number; y: number }, q: { x: number; y: number }, r: Rect): boolean {
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  for (const [pp, qq] of [[-dx, p.x - r.x0], [dx, r.x1 - p.x], [-dy, p.y - r.y0], [dy, r.y1 - p.y]]) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const t = qq / pp;
    if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t1 - t0 > 1e-6;
}

export function checkScene(lesson: Lesson, steps: StepInput[], canvas: Record<Size, { w: number; h: number }> = CANVAS): { problems: Problem[]; hiddenLabels: number; swipeSteps: number } {
  const routes = routeLesson(lesson);
  const arrows = edgeArrows(lesson);
  const cams: Record<Size, CameraPlan | null> = { desktop: null, phone: null };
  const problems: Problem[] = [];
  let hiddenLabels = 0, swipeSteps = 0;
  steps.forEach(({ state, fresh }, i) => {
    const L = layoutScene(lesson, state, fresh, routes, arrows);
    const add = (size: Size | "-", text: string, error = true) => problems.push({ step: i + 1, size, text, error });

    // Links through models they don't connect (the model shrunk a little, so grazing a corner is fine).
    for (const e of L.edges) {
      const pts = routes.get(e.id)!.pts;
      for (const n of L.solids) {
        if (n.id === e.from || n.id === e.to) continue;
        const f = footprint(n), hw = (f.w / 2) * 0.8, hd = (f.d / 2) * 0.8;
        const r = { x0: n.x - hw, x1: n.x + hw, y0: n.y - hd, y1: n.y + hd };
        if (pts.some((p, k) => k > 0 && segmentHits(pts[k - 1], p, r))) add("-", `link ${e.id} runs through ${n.id}`);
      }
    }
    // Labels on top of each other (pills inset 2px, so touching edges are fine).
    for (let a = 0; a < L.labels.length; a++) for (let b = a + 1; b < L.labels.length; b++) {
      const A = L.labels[a], B = L.labels[b];
      const ra = { x0: A.x - A.w / 2 + 2, x1: A.x + A.w / 2 - 2, y0: A.y + 2, y1: A.y + 20 };
      const rb = { x0: B.x - B.w / 2 + 2, x1: B.x + B.w / 2 - 2, y0: B.y + 2, y1: B.y + 20 };
      if (overlap(ra, rb) > 0) add("-", `labels "${A.text}" and "${B.text}" overlap`);
    }
    hiddenLabels += L.droppedLabels.length; // by design (clean beats complete): counted, not listed

    // Desktop: fit and text size, with the camera holding between steps as the app does.
    {
      const { w, h } = canvas.desktop, m = marginFor(w);
      const bw = L.box.x1 - L.box.x0, bh = L.box.y1 - L.box.y0;
      const fit = Math.min((w - 2 * m) / bw, (h - 2 * m) / bh);
      const cam = (cams.desktop = planCamera(L.box, w, h, cams.desktop));
      // At the smallest zoom, how far the content runs past the canvas edge (screen px, each side).
      const over = fit < MIN_ZOOM ? Math.max(bw * MIN_ZOOM - w, bh * MIN_ZOOM - h) / 2 : 0;
      if (over > 2) add("desktop", `cut off: the diagram runs about ${over.toFixed(0)}px past the edge; show fewer models at once or move them closer`);
      const px = Math.min(NODE_FONT, EDGE_FONT) * cam.zoom;
      if (px < MIN_DESKTOP_TEXT) add("desktop", `labels shrink to ${px.toFixed(1)}px to fit, smaller than any sample: show fewer models at once or move them closer`, false);
    }
    // Phone: the camera zooms in on the step (planPhoneCamera), so labels must stay readable and the
    // step must fit at that zoom. Anything wider than the screen is reached by swiping, which is a warning.
    {
      const { w, h } = canvas.phone, m = marginFor(w);
      const cam = (cams.phone = planPhoneCamera(L.box, L.focusBox, w, h, cams.phone));
      const px = Math.min(NODE_FONT, EDGE_FONT) * cam.zoom;
      if (px < MIN_PHONE_TEXT) add("phone", `labels are ${px.toFixed(1)}px on a phone, below ${MIN_PHONE_TEXT}px`);
      const fw = (L.focusBox.x1 - L.focusBox.x0) * cam.zoom, fh = (L.focusBox.y1 - L.focusBox.y0) * cam.zoom;
      // Normal for a zoomed-in phone view (most tours have some): counted for the summary, not listed.
      if (fw > w - 2 * m + 2 || fh > h - 2 * m + 2) swipeSteps++;
    }
  });
  return { problems, hiddenLabels, swipeSteps };
}
