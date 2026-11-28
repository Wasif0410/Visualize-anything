import type { Lesson, SceneEdge, SceneNode } from "../types";
import { footprint, modelFor, SIZE, type ModelKind } from "../lib/modelKind";
import { P } from "./iso";

/**
 * Link routing. Links run along the floor grid in clean L-shapes, like the
 * reference, and never overlap:
 *   1. A small A* search over "columns + lanes" (the lanes between models are
 *      always clear) finds each link's path with few turns. Running along a
 *      lane another link already uses is very expensive, crossing one costs a
 *      little, so links spread out.
 *   2. Links that leave a model on the same side get their own port on that
 *      side, ordered by where they head, so they run as parallel tracks and
 *      peel off without crossing. Links between the same two models share one
 *      route and run side by side.
 *   3. A last pass nudges apart any two stretches that still lie on top of
 *      each other.
 * Paths are computed once per lesson (every node counts, shown or not), so a
 * link never jumps when other nodes appear.
 */

export interface FloorPt { x: number; y: number }
export interface Route { id: string; pts: FloorPt[] }

const GAP = 0.2; // floor gap between a link's end and the model it touches
const OUTER = 0.9; // outer lane distance beyond the outermost footprints
const TURN = 3.2; // cost of one turn, in floor units
const HIDDEN = 1.2; // cost of leaving or arriving through a back face that still shows
const HIDDEN_END = 14; // cost of an end that the model's own body would hide
const SHARE_LANE = 8; // cost of running along a stretch another link uses
const SHARE_SIDE = 1.5; // cost of leaving a model on a side another link already uses
const CROSS = 2.5; // cost of crossing another link
const TRACK = 0.42; // preferred distance between parallel tracks (floor units)
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** Half the footprint of a node's model along x and y (floor units). */
export function halfFoot(n: SceneNode) {
  const f = footprint(n);
  return { hx: f.w / 2, hy: f.d / 2 };
}

/** Lattice along one axis: lane, column 0, lane, column 1, ..., lane. Node columns sit at odd indices. */
function lattice(vals: { v: number; half: number }[]) {
  const cols: { v: number; half: number }[] = [];
  for (const { v, half } of [...vals].sort((a, b) => a.v - b.v)) {
    const last = cols[cols.length - 1];
    if (last && Math.abs(last.v - v) < 1e-3) last.half = Math.max(last.half, half);
    else cols.push({ v, half });
  }
  const at: number[] = [cols[0].v - cols[0].half - OUTER];
  cols.forEach((c, i) => {
    at.push(c.v);
    const next = cols[i + 1];
    at.push(next ? (c.v + c.half + next.v - next.half) / 2 : c.v + c.half + OUTER);
  });
  const index = (v: number) => 1 + 2 * cols.findIndex((c) => Math.abs(c.v - v) < 1e-3);
  return { at, index };
}

type Cell = { i: number; j: number };
interface Link { e: SceneEdge; a: SceneNode; b: SceneNode; pts: FloorPt[]; k: number }

export function routeLesson(lesson: Lesson): Map<string, Route> {
  const out = new Map<string, Route>();
  const solids = lesson.nodes.filter((n) => n.shape !== "zone");
  if (solids.length === 0) return out;
  const byId = new Map(solids.map((n) => [n.id, n]));
  const LX = lattice(solids.map((n) => ({ v: n.x, half: halfFoot(n).hx })));
  const LY = lattice(solids.map((n) => ({ v: n.y, half: halfFoot(n).hy })));
  const key = (c: Cell) => `${c.i},${c.j}`;
  const segKey = (p: Cell, q: Cell) => (p.i < q.i || (p.i === q.i && p.j < q.j) ? `${key(p)}>${key(q)}` : `${key(q)}>${key(p)}`);
  const cellOf = (n: SceneNode): Cell => ({ i: LX.index(n.x), j: LY.index(n.y) });
  const nodeCells = new Set(solids.map((n) => key(cellOf(n))));
  const usedSeg = new Map<string, number>();
  const usedPt = new Map<string, number>();

  // 1. Route each pair of models once; every link between them shares that route.
  const bundles = new Map<string, SceneEdge[]>();
  for (const e of lesson.edges) {
    if (!byId.has(e.from) || !byId.has(e.to)) continue;
    const pk = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`;
    bundles.set(pk, [...(bundles.get(pk) ?? []), e]);
  }
  const links: Link[] = [];
  for (const group of bundles.values()) {
    const first = group[0];
    const a = byId.get(first.from)!, b = byId.get(first.to)!;
    const path = search(a, b);
    if (!path) continue;
    for (let k = 1; k < path.length; k++) usedSeg.set(segKey(path[k - 1], path[k]), (usedSeg.get(segKey(path[k - 1], path[k])) ?? 0) + 1);
    for (const p of path) if (!nodeCells.has(key(p))) usedPt.set(key(p), (usedPt.get(key(p)) ?? 0) + 1);
    const floor = corners(path).map((p) => ({ x: LX.at[p.i], y: LY.at[p.j] }));
    group.forEach((e, k) => {
      const same = e.from === first.from;
      links.push({ e, a: byId.get(e.from)!, b: byId.get(e.to)!, pts: (same ? floor : [...floor].reverse()).map((p) => ({ ...p })), k: same ? k : -k });
    });
  }

  // 2. Ports: links leaving a model on the same side get their own track there.
  type End = { link: Link; atStart: boolean; axis: "x" | "y"; sort: number };
  const ends = new Map<string, End[]>();
  for (const L of links) {
    const n = L.pts.length;
    for (const atStart of [true, false]) {
      const node = atStart ? L.a : L.b;
      const p = atStart ? L.pts[0] : L.pts[n - 1], q = atStart ? L.pts[1] : L.pts[n - 2];
      const out = { x: Math.sign(q.x - p.x), y: Math.sign(q.y - p.y) };
      const axis: "x" | "y" = out.x !== 0 ? "y" : "x"; // the axis tracks are spread along
      // Order by where the link heads, so tracks peel off without crossing; links of one bundle keep the
      // same order at both ends (by their side of the direction of travel).
      const far = atStart ? L.pts[n - 1] : L.pts[0];
      const travel = atStart ? out : { x: -out.x, y: -out.y };
      const normal = axis === "y" ? travel.x : -travel.y;
      const sort = (axis === "y" ? far.y - p.y : far.x - p.x) + L.k * normal * 1e-3;
      const side = `${node.id}:${out.x},${out.y}`;
      ends.set(side, [...(ends.get(side) ?? []), { link: L, atStart, axis, sort }]);
    }
  }
  const offset = new Map<string, number>(); // `${edgeId}:start|end` → track offset along the side's axis
  const crowd = new Map<string, number>(); // same key → how many links share that side
  for (const group of ends.values()) {
    group.sort((p, q) => p.sort - q.sort);
    const node = group[0].atStart ? group[0].link.a : group[0].link.b;
    const f = halfFoot(node);
    const face = (group[0].axis === "x" ? f.hx : f.hy) * 2;
    // Same spacing everywhere (so a bundle stays straight), tighter only when a side is crowded.
    const step = group.length * TRACK <= face * 1.15 ? TRACK : Math.max(0.24, (face * 1.15) / group.length);
    group.forEach((g) => crowd.set(`${g.link.e.id}:${g.atStart ? "start" : "end"}`, group.length));
    group.forEach((g, idx) => offset.set(`${g.link.e.id}:${g.atStart ? "start" : "end"}`, (idx - (group.length - 1) / 2) * step));
  }
  for (const L of links) {
    const oS = offset.get(`${L.e.id}:start`) ?? 0, oT = offset.get(`${L.e.id}:end`) ?? 0;
    const p = L.pts, n = p.length;
    const shift = (pt: FloorPt, seg: [FloorPt, FloorPt], o: number) => {
      if (seg[0].x !== seg[1].x) pt.y += o; else pt.x += o;
    };
    if (n === 2) {
      const seg: [FloorPt, FloorPt] = [{ ...p[0] }, { ...p[1] }];
      const cS = crowd.get(`${L.e.id}:start`) ?? 1, cT = crowd.get(`${L.e.id}:end`) ?? 1;
      // One straight line where possible: take the crowded end's track (a lone end can sit off-centre).
      const one = Math.abs(oS - oT) < 0.06 ? (oS + oT) / 2 : cT === 1 ? oS : cS === 1 ? oT : null;
      if (one !== null) { shift(p[0], seg, one); shift(p[1], seg, one); }
      else {
        // Both ends crowded: a small jog, a third of the way along so the far end keeps a long run.
        const m1 = { x: p[0].x + (p[1].x - p[0].x) / 3, y: p[0].y + (p[1].y - p[0].y) / 3 }, m2 = { ...m1 };
        shift(p[0], seg, oS); shift(m1, seg, oS); shift(m2, seg, oT); shift(p[1], seg, oT);
        L.pts = [p[0], m1, m2, p[1]];
      }
    } else {
      const s1: [FloorPt, FloorPt] = [{ ...p[0] }, { ...p[1] }], s2: [FloorPt, FloorPt] = [{ ...p[n - 2] }, { ...p[n - 1] }];
      shift(p[0], s1, oS); shift(p[1], s1, oS);
      shift(p[n - 2], s2, oT); shift(p[n - 1], s2, oT);
    }
  }

  // 3. Nudge apart any stretches of different links that still lie on top of each other.
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (let x = 0; x < links.length; x++) for (let y = x + 1; y < links.length; y++) {
      const A = links[x].pts, B = links[y].pts;
      for (let s = 1; s < A.length; s++) for (let t = 1; t < B.length; t++) {
        const a0 = A[s - 1], a1 = A[s], b0 = B[t - 1], b1 = B[t];
        const ax = Math.abs(a0.y - a1.y) < 1e-6 && Math.abs(a0.x - a1.x) > 1e-6, bx = Math.abs(b0.y - b1.y) < 1e-6 && Math.abs(b0.x - b1.x) > 1e-6;
        const ay = Math.abs(a0.x - a1.x) < 1e-6 && Math.abs(a0.y - a1.y) > 1e-6, by = Math.abs(b0.x - b1.x) < 1e-6 && Math.abs(b0.y - b1.y) > 1e-6;
        let along: "x" | "y" | null = null;
        if (ax && bx && Math.abs(a0.y - b0.y) < 0.14) along = "x";
        if (ay && by && Math.abs(a0.x - b0.x) < 0.14) along = "y";
        if (!along) continue;
        const lo = (u: FloorPt, v: FloorPt) => Math.min(u[along!], v[along!]), hi = (u: FloorPt, v: FloorPt) => Math.max(u[along!], v[along!]);
        if (Math.min(hi(a0, a1), hi(b0, b1)) - Math.max(lo(a0, a1), lo(b0, b1)) < 0.05) continue;
        // Move B's stretch over by one track (and its corner points with it).
        const o = (along === "x" ? b0.y - a0.y : b0.x - a0.x) >= 0 ? TRACK : -TRACK;
        const mv = (pt: FloorPt) => { if (along === "x") pt.y += o; else pt.x += o; };
        mv(b0); mv(b1);
        moved = true;
      }
    }
    if (!moved) break;
  }

  // 4. Trim the ends so links stop just short of the models.
  for (const L of links) {
    trim(L.pts, 0, L.a);
    trim(L.pts, L.pts.length - 1, L.b);
    out.set(L.e.id, { id: L.e.id, pts: L.pts });
  }
  return out;

  function corners(path: Cell[]) {
    return path.filter((p, k) => {
      if (k === 0 || k === path.length - 1) return true;
      const q = path[k - 1], r = path[k + 1];
      return (p.i - q.i) * (r.j - p.j) !== (p.j - q.j) * (r.i - p.i);
    });
  }

  /**
   * A* over the lattice. A link that meets a model on one of its two back
   * faces is hidden by the model's own body for about (model height / 56)
   * floor units, so such an end is fine only when its straight run is long
   * enough to still show; otherwise it costs a lot and the search comes round
   * to a front face instead.
   */
  function search(sn: SceneNode, tn: SceneNode) {
    const s = cellOf(sn), t = cellOf(tn);
    type St = { i: number; j: number; d: number; g: number; f: number; run: number; firstDone: boolean; prev: St | null };
    const ni = LX.at.length, nj = LY.at.length;
    const h = (i: number, j: number) => Math.abs(LX.at[i] - LX.at[t.i]) + Math.abs(LY.at[j] - LY.at[t.j]);
    const backEnd = (n: SceneNode, axisX: boolean, run: number) => {
      const half = axisX ? halfFoot(n).hx : halfFoot(n).hy;
      const visible = run - half - GAP - hiddenDepth(n);
      return visible < 0.3 ? HIDDEN_END : HIDDEN;
    };
    const open: St[] = [];
    const best = new Map<string, number>();
    for (let d = 0; d < 4; d++) open.push({ i: s.i, j: s.j, d, g: 0, f: h(s.i, s.j), run: 0, firstDone: false, prev: null });
    let guard = 0;
    while (open.length && guard++ < 40000) {
      open.sort((p, q) => p.f - q.f);
      const cur = open.shift()!;
      if (cur.i === t.i && cur.j === t.j && cur.prev) {
        const pts: Cell[] = [];
        for (let c: St | null = cur; c; c = c.prev) pts.unshift({ i: c.i, j: c.j });
        return pts;
      }
      for (let nd = 0; nd < 4; nd++) {
        if (cur.prev === null && nd !== cur.d) continue; // the first move goes the chosen way
        const [dx, dy] = DIRS[nd];
        if (cur.prev && dx === -DIRS[cur.d][0] && dy === -DIRS[cur.d][1]) continue;
        const nxt = { i: cur.i + dx, j: cur.j + dy };
        if (nxt.i < 0 || nxt.i >= ni || nxt.j < 0 || nxt.j >= nj) continue;
        const isTarget = nxt.i === t.i && nxt.j === t.j;
        if (nodeCells.has(key(nxt)) && !isTarget) continue;
        const step = Math.abs(LX.at[nxt.i] - LX.at[cur.i]) + Math.abs(LY.at[nxt.j] - LY.at[cur.j]);
        const turning = cur.prev !== null && nd !== cur.d;
        const run = turning ? step : cur.run + step;
        const shared = usedSeg.get(segKey(cur, nxt)) ?? 0;
        const touchesNode = nodeCells.has(key(cur)) || isTarget;
        let g = cur.g + step + (turning ? TURN : 0) + shared * (touchesNode ? SHARE_SIDE : SHARE_LANE) + (usedPt.get(key(nxt)) ?? 0) * CROSS;
        let firstDone = cur.firstDone;
        // The first stretch ends at the first turn (or at the target): judge the start's face then.
        const leftBack = !firstDone && DIRS[cur.prev === null ? nd : firstDir(cur)][0] + DIRS[cur.prev === null ? nd : firstDir(cur)][1] < 0;
        if (!firstDone && (turning || isTarget)) {
          const firstRun = turning ? cur.run : run;
          const d0 = cur.prev === null ? nd : firstDir(cur);
          if (leftBack) g += backEnd(sn, DIRS[d0][0] !== 0, firstRun);
          firstDone = true;
        }
        // Arriving while moving +x or +y enters the target through a back face.
        if (isTarget && nd <= 1) g += backEnd(tn, dx !== 0, run);
        const sk = `${key(nxt)},${nd}`;
        if ((best.get(sk) ?? Infinity) <= g) continue;
        best.set(sk, g);
        open.push({ ...nxt, d: nd, g, f: g + h(nxt.i, nxt.j), run, firstDone, prev: cur });
      }
    }
    return null;

    function firstDir(c: St): number {
      let x: St = c;
      while (x.prev && x.prev.prev) x = x.prev;
      return x.d;
    }
  }
}

/** How far behind a model (floor units) its own body hides the floor: its drawn height over one cell's height. */
function hiddenDepth(n: SceneNode) {
  return (footprint(n).h * (OCCLUDE[modelFor(n)] ?? 0.8)) / 56;
}

/** How solid a model is from behind: thin or floating things (a sign, a cloud) hide less of the floor. */
const OCCLUDE: Partial<Record<ModelKind, number>> = {
  sign: 0.35, key: 0.4, cloud: 0.35, bubble: 0.35, envelope: 0.35, creditcard: 0.45, receipt: 0.45,
  checks: 0.5, shield: 0.55, phone: 0.5, website: 0.5, dashboard: 0.55, desk: 0.6,
};

/**
 * Pull one end of a polyline back so it stops just short of the model. On a
 * model's two back faces the model's own body hides the floor behind it, so
 * there the end stops where the line comes out from behind the model: the
 * arrowhead then sits against the model's outline instead of disappearing.
 * Never shortens a stretch below a small minimum (so an arrow can't flip).
 */
function trim(pts: FloorPt[], k: number, n: SceneNode) {
  const f = halfFoot(n);
  const m = k === 0 ? 1 : pts.length - 2;
  const p = pts[k], q = pts[m];
  const dx = Math.sign(q.x - p.x), dy = Math.sign(q.y - p.y);
  const len = Math.abs(q.x - p.x) + Math.abs(q.y - p.y);
  const base = (dx !== 0 ? f.hx : f.hy) + GAP;
  // Walk out from the footprint until the line is no longer behind the model's drawn body.
  let inset = base;
  while (inset < len - 0.45 && hiddenBy(n, { x: p.x + dx * inset, y: p.y + dy * inset })) inset += 0.04;
  if (inset > base) inset += 0.08; // clear the outline so the whole arrowhead shows
  // Leave at least ~0.45 floor units of line so two arrowheads still fit.
  inset = Math.min(inset, Math.max(base, len - 0.45));
  pts[k] = { x: p.x + dx * inset, y: p.y + dy * inset };
}

/**
 * Is this floor point hidden behind the model's solid body on screen? The body
 * is a box (footprint and height of the model's solid part, see BODY), projected
 * exactly as it is drawn; the point is hidden when it falls inside that outline.
 */
function hiddenBy(n: SceneNode, pt: FloorPt) {
  const kind = modelFor(n), k = n.size ?? 1;
  const b = BODY[kind] ?? SIZE[kind];
  const w = b.w * k, d = b.d * k, h = b.h * k;
  const x0 = n.x - w / 2, x1 = n.x + w / 2, y0 = n.y - d / 2, y1 = n.y + d / 2;
  const poly = [P(x0, y0, h), P(x1, y0, h), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0), P(x0, y1, h)];
  const s = P(pt.x, pt.y, 0);
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], c = poly[j];
    if ((a.y > s.y) !== (c.y > s.y) && s.x < ((c.x - a.x) * (s.y - a.y)) / (c.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/**
 * The solid part of each model, as a box: footprint in cells, height in px.
 * Thin or open models (a sign, a phone on a slab, a person at a desk) only
 * hide the floor with their low base; round ones (a database) are narrower
 * than their tile.
 */
const BODY: Partial<Record<ModelKind, { w: number; d: number; h: number }>> = {
  database: { w: 0.62, d: 0.62, h: 52 },
  coins: { w: 0.8, d: 0.8, h: 26 },
  bank: { w: 1.15, d: 1.15, h: 66 },
  vault: { w: 1.0, d: 1.0, h: 70 },
  cabinet: { w: 0.9, d: 0.9, h: 80 },
  server: { w: 0.9, d: 0.9, h: 92 },
  ledger: { w: 0.95, d: 1.1, h: 32 },
  papers: { w: 0.9, d: 1.05, h: 24 },
  chip: { w: 0.85, d: 0.85, h: 16 },
  app: { w: 1.6, d: 1.6, h: 62 },
  module: { w: 1.0, d: 1.0, h: 46 },
  desk: { w: 1.5, d: 1.5, h: 22 },
  phone: { w: 1.1, d: 1.1, h: 16 },
  website: { w: 1.4, d: 1.4, h: 16 },
  dashboard: { w: 1.4, d: 1.4, h: 16 },
  checks: { w: 1.2, d: 1.2, h: 16 },
  shield: { w: 1.2, d: 1.2, h: 16 },
  creditcard: { w: 1.2, d: 1.2, h: 16 },
  receipt: { w: 1.2, d: 1.2, h: 16 },
  envelope: { w: 1.2, d: 1.2, h: 12 },
  bubble: { w: 1.2, d: 1.2, h: 12 },
  cloud: { w: 1.2, d: 1.2, h: 12 },
  key: { w: 1.2, d: 1.2, h: 14 },
  sign: { w: 0.7, d: 0.7, h: 10 },
};

/** Point at fraction u (0..1) of a polyline's length. */
export function along<T extends { x: number; y: number }>(pts: T[], u: number): { x: number; y: number } {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); seg.push(l); total += l; }
  let d = Math.max(0, Math.min(1, u)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? d / seg[i] : 0;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k };
    }
    d -= seg[i];
  }
  return pts[0];
}
