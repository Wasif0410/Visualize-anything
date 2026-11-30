import type { Flow, IconName, Lesson, NodeStatus, SceneNode, Tone } from "../types";
import { faceLabelled, footprint, modelFor, SIZE } from "../lib/modelKind";
import { ZONE_PAD } from "../lib/arrange";
import { P, type Pt } from "./iso";
import { along, type Route } from "./route";

/**
 * Where everything in a scene goes: which models, zones and links are shown, where each label
 * pill sits, and the box the camera frames. Pure (no DOM), so the scene draws from it and
 * `npm run layout` checks every step of every lesson with the same numbers, without a browser.
 */

export interface SceneState {
  visible: Set<string>;
  focus: Set<string>;
  flows: Flow[];
  badges: Record<string, string>;
  /** Node id → status. Absent = drawn normally. */
  status?: Record<string, NodeStatus>;
}

export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Arrows = Map<string, { start: boolean; end: boolean }>;

export interface PlacedLabel {
  key: string; id: string; x: number; y: number; w: number; text: string; sub?: string; icon?: IconName;
  kind: "node" | "edge" | "badge"; tone?: Tone;
}

export interface SceneLayout {
  solids: SceneNode[];
  zones: SceneNode[];
  edges: Lesson["edges"];
  labels: PlacedLabel[];
  /** Link labels that had no clear spot and were left out. */
  droppedLabels: string[];
  /** Everything visible, which the camera frames on a desktop and fits on a phone when it can. */
  box: Rect;
  /** What the step is about (on a phone the camera zooms in here). See `focusBox` below. */
  focusBox: Rect;
}

export const CH = 0.6; // JetBrains Mono advance width per unit of font size
export const PILL_H = 22;
/** Font size (scene px) of node and link labels. */
export const NODE_FONT = 11.5;
export const EDGE_FONT = 10.5;

/**
 * Arrowheads show where things travel, matching the dots: forward dots → arrow at `to`, dots coming
 * back → arrow at `from`. A link with no dots points from `from` to `to`. `oneWay` forces one arrow.
 */
export function edgeArrows(lesson: Lesson): Arrows {
  const m: Arrows = new Map();
  for (const e of lesson.edges) {
    let fwd = false, back = false;
    for (const s of lesson.steps) for (const f of s.flows ?? []) if (f.edge === e.id) { if (f.dir === "back") back = true; else fwd = true; }
    if (e.oneWay || (!fwd && !back)) m.set(e.id, { start: false, end: true });
    else m.set(e.id, { start: back, end: fwd });
  }
  return m;
}

export function layoutScene(lesson: Lesson, state: SceneState, fresh: Set<string>, routes: Map<string, Route>, arrows: Arrows): SceneLayout {
  const byId = new Map(lesson.nodes.map((n) => [n.id, n]));
  const solids = lesson.nodes.filter((n) => n.shape !== "zone" && state.visible.has(n.id)).sort((a, b) => a.x + a.y - (b.x + b.y));
  // A zone hugs the members that are shown so far, and grows as more appear.
  const zones = lesson.nodes.filter((n) => n.shape === "zone" && state.visible.has(n.id)).flatMap((z) => {
    if (!z.members) return [z];
    const shown = z.members.map((id) => byId.get(id)!).filter((m) => m && state.visible.has(m.id));
    if (shown.length === 0) return [];
    const x0 = Math.min(...shown.map((m) => m.x - footprint(m).w / 2)) - ZONE_PAD, x1 = Math.max(...shown.map((m) => m.x + footprint(m).w / 2)) + ZONE_PAD;
    const y0 = Math.min(...shown.map((m) => m.y - footprint(m).d / 2)) - ZONE_PAD, y1 = Math.max(...shown.map((m) => m.y + footprint(m).d / 2)) + ZONE_PAD;
    return [{ ...z, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }];
  });
  const edges = lesson.edges.filter((e) => state.visible.has(e.id) && routes.has(e.id));
  const screenRoute = (id: string): Pt[] => routes.get(id)!.pts.map((p) => P(p.x, p.y));

  /* ---------------------------------------------- labels, placed so they don't cover each other */
  const taken: Rect[] = solids.map(modelRect);
  const tips: Rect[] = [];
  // Keep pills off the arrowheads.
  for (const e of edges) {
    const pts = screenRoute(e.id), a = arrows.get(e.id);
    const tip = (p: Pt) => { const r = { x0: p.x - 9, x1: p.x + 9, y0: p.y - 8, y1: p.y + 8 }; taken.push(r); tips.push(r); };
    if (a?.end) tip(pts[pts.length - 1]);
    if (a?.start) tip(pts[0]);
  }
  const hits = (r: Rect) => taken.reduce((acc, q) => {
    const ox = Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0) + 3, oy = Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0) + 2;
    return ox > 0 && oy > 0 ? acc + ox * oy : acc;
  }, 0);
  const labels: PlacedLabel[] = [];
  const droppedLabels: string[] = [];
  // Name pills under each model (modules carry their name on the front face instead).
  for (const n of solids) {
    if (faceLabelled(modelFor(n))) continue;
    const s = SIZE[modelFor(n)], k = n.size ?? 1;
    const a = P(n.x + (s.w * k) / 2, n.y + (s.d * k) / 2);
    const w = pillWidth(n.label, NODE_FONT, n.sublabel, 10, Boolean(n.icon));
    let best = { x: a.x, y: a.y + 9 }, bestScore = Infinity;
    for (const [dx, dy] of [[0, 9], [-w * 0.45, 4], [w * 0.45, 4], [0, 26], [-w * 0.75, 0], [w * 0.75, 0]]) {
      const r = { x0: a.x + dx - w / 2, x1: a.x + dx + w / 2, y0: a.y + dy, y1: a.y + dy + PILL_H };
      const onTip = tips.some((q) => Math.min(r.x1, q.x1) > Math.max(r.x0, q.x0) && Math.min(r.y1, q.y1) > Math.max(r.y0, q.y0));
      const score = hits(r) + (onTip ? 5000 : 0) + Math.abs(dx) * 0.35 + Math.abs(dy - 9) * 0.6;
      if (score < bestScore) { bestScore = score; best = { x: a.x + dx, y: a.y + dy }; }
    }
    taken.push({ x0: best.x - w / 2, x1: best.x + w / 2, y0: best.y, y1: best.y + PILL_H });
    labels.push({ key: `n-${n.id}`, id: n.id, x: best.x, y: best.y, w, text: n.label, sub: n.sublabel, icon: n.icon, kind: "node" });
  }
  // Badges above the model they belong to (or above a link's middle).
  for (const [id, text] of Object.entries(state.badges)) {
    if (!state.visible.has(id)) continue;
    const n = byId.get(id);
    const w = pillWidth(text, EDGE_FONT);
    let x: number, y: number;
    if (n) { const r = modelRect(n); x = (r.x0 + r.x1) / 2; y = r.y0 - PILL_H - 8; }
    else if (routes.has(id)) { const m = along(screenRoute(id), 0.5); x = m.x; y = m.y - PILL_H - 12; }
    else continue;
    // Lift a badge clear of any arrowhead or label it would cover.
    const clashes = (q: Rect) => Math.min(x + w / 2, q.x1) > Math.max(x - w / 2, q.x0) && Math.min(y + PILL_H, q.y1) > Math.max(y, q.y0);
    const pills = () => labels.map((l) => ({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y, y1: l.y + PILL_H }));
    for (let tries = 0; tries < 6 && (tips.some(clashes) || pills().some(clashes)); tries++) y -= 14;
    taken.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + PILL_H });
    labels.push({ key: `b-${id}-${text}`, id, x, y, w, text, kind: "badge", tone: n?.tone ?? "amber" });
  }
  // Link labels: only for links this step is about (new, highlighted, or carrying dots), so busy
  // diagrams stay calm. Each slides along its link to the first clear spot.
  const flowing = new Set(state.flows.map((f) => f.edge));
  for (const e of edges) {
    if (!e.label) continue;
    if (!fresh.has(e.id) && !state.focus.has(e.id) && !flowing.has(e.id)) continue;
    const pts = screenRoute(e.id);
    const w = pillWidth(e.label, EDGE_FONT);
    let best = along(pts, 0.5), bestScore = Infinity, bestHit = Infinity;
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78]) {
      // On the link, or sitting just beside it (above or below), whichever is clear.
      for (const side of [0, -1, 1]) {
        const m0 = along(pts, t);
        const m = { x: m0.x, y: m0.y + side * (PILL_H * 0.5 + 6) };
        const box = { x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - PILL_H / 2, y1: m.y + PILL_H / 2 };
        // Covering an arrowhead or another label is never acceptable.
        const onTip = tips.some((q) => Math.min(box.x1, q.x1) > Math.max(box.x0, q.x0) && Math.min(box.y1, q.y1) > Math.max(box.y0, q.y0));
        const onPill = labels.some((l) => Math.min(box.x1, l.x + l.w / 2) > Math.max(box.x0, l.x - l.w / 2) && Math.min(box.y1, l.y + PILL_H) > Math.max(box.y0, l.y));
        const hit = hits(box) + (onTip || onPill ? 1e6 : 0);
        const score = hit + Math.abs(t - 0.5) * 60 + Math.abs(side) * 14;
        if (score < bestScore) { bestScore = score; best = m; bestHit = hit; }
      }
    }
    // No clear spot: leave the label out rather than pile it on something (clean beats complete).
    if (bestHit > w * 4) { droppedLabels.push(e.id); continue; }
    taken.push({ x0: best.x - w / 2, x1: best.x + w / 2, y0: best.y - PILL_H / 2, y1: best.y + PILL_H / 2 });
    labels.push({ key: `e-${e.id}`, id: e.id, x: best.x, y: best.y - PILL_H / 2, w, text: e.label, kind: "edge" });
  }

  /* ---------------------------------------------- what the camera frames: everything visible */
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const add = (r: Rect) => { b.x0 = Math.min(b.x0, r.x0); b.y0 = Math.min(b.y0, r.y0); b.x1 = Math.max(b.x1, r.x1); b.y1 = Math.max(b.y1, r.y1); };
  for (const n of solids) add(modelRect(n));
  for (const l of labels) add({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y, y1: l.y + PILL_H + 2 });
  for (const e of edges) for (const p of screenRoute(e.id)) add({ x0: p.x, x1: p.x, y0: p.y, y1: p.y });
  for (const z of zones) for (const p of zoneCorners(z)) add({ x0: p.x, x1: p.x, y0: p.y, y1: p.y });
  const box = Number.isFinite(b.x0) ? b : { x0: -200, y0: -120, x1: 200, y1: 120 };

  /* ---------------------------------------------- what the step is about: focused ids, else the newly shown ones */
  const focusIds = state.focus.size > 0 ? state.focus : fresh;
  const fb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const fadd = (r: Rect) => { fb.x0 = Math.min(fb.x0, r.x0); fb.y0 = Math.min(fb.y0, r.y0); fb.x1 = Math.max(fb.x1, r.x1); fb.y1 = Math.max(fb.y1, r.y1); };
  for (const n of solids) if (focusIds.has(n.id)) fadd(modelRect(n));
  for (const l of labels) if (focusIds.has(l.id)) fadd({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y, y1: l.y + PILL_H + 2 });
  for (const e of edges) if (focusIds.has(e.id)) for (const p of screenRoute(e.id)) fadd({ x0: p.x, x1: p.x, y0: p.y, y1: p.y });
  const focusBox = Number.isFinite(fb.x0) ? fb : box;

  return { solids, zones, edges, labels, droppedLabels, box, focusBox };
}

/* ------------------------------------------------------------ geometry helpers */

export function pillWidth(text: string, size: number, sub?: string, subSize = 10, icon = false) {
  return 18 + (icon ? 16 : 0) + text.length * size * CH + (sub ? 7 + sub.length * subSize * CH : 0);
}

/** Screen rectangle a model covers (footprint plus height). */
export function modelRect(n: SceneNode): Rect {
  const s = SIZE[modelFor(n)], k = n.size ?? 1;
  const hw = (s.w * k) / 2, hd = (s.d * k) / 2;
  return {
    x0: P(n.x - hw, n.y + hd).x, x1: P(n.x + hw, n.y - hd).x,
    y0: P(n.x - hw, n.y - hd).y - s.h * k, y1: P(n.x + hw, n.y + hd).y + 4,
  };
}

export function zoneCorners(n: SceneNode): Pt[] {
  const w = n.w ?? 4, h = n.h ?? 4;
  const x0 = n.x - w / 2, x1 = n.x + w / 2, y0 = n.y - h / 2, y1 = n.y + h / 2;
  return [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
}
