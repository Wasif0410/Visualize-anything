import type { Lesson, SceneNode } from "../types";
import { footprint } from "./modelKind";

/**
 * Tidy layout. Lesson files place nodes by hand; that keeps the story's intent
 * but the raw positions are uneven. This snaps every node onto rows and
 * columns (like the reference, where links run along the grid in clean
 * L-shapes), keeps the relative arrangement and never stacks two nodes on one
 * spot. Columns and rows are as wide as their biggest model plus a fixed gap,
 * so a big model (the app) gets more room and small ones sit closer: size
 * shows importance without crowding. Zones become neat floor rectangles
 * around their nodes. The renderer and the validator both use the result.
 *
 * Floor axes: x runs toward the screen's lower right, y toward its lower left.
 */

/** Clear floor between the footprints of neighbouring columns / rows (room for links and name pills). */
export const GAP = 2.3;
/** Zone margin around its members' footprints. */
export const ZONE_PAD = 0.62;

export function arrange(lesson: Lesson): Lesson {
  const solids = lesson.nodes.filter((n) => n.shape !== "zone");
  const zones = lesson.nodes.filter((n) => n.shape === "zone");
  if (solids.length === 0) return lesson;

  // Zone membership, judged from the hand-placed positions.
  const memberOf = new Map<string, string>();
  for (const z of zones) {
    const hw = (z.w ?? 3) / 2 + 0.01, hh = (z.h ?? 3) / 2 + 0.01;
    for (const n of solids) if (!memberOf.has(n.id) && Math.abs(n.x - z.x) <= hw && Math.abs(n.y - z.y) <= hh) memberOf.set(n.id, z.id);
  }

  // 1. Snap to grid cells (hand-placed spacing is ~3 units), resolving clashes to the nearest free cell.
  const taken = new Set<string>();
  const cell = new Map<string, { gx: number; gy: number }>();
  const order = [...solids].sort((a, b) => a.x + a.y - (b.x + b.y)); // back to front: earlier nodes keep their spot
  for (const n of order) {
    const fx = n.x / 3.2, fy = n.y / 3.2;
    const gx0 = Math.round(fx), gy0 = Math.round(fy);
    let best = { gx: gx0, gy: gy0 };
    let found = !taken.has(`${gx0},${gy0}`);
    for (let r = 1; !found && r < 6; r++) {
      const ring: { gx: number; gy: number; d: number }[] = [];
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const gx = gx0 + dx, gy = gy0 + dy;
        if (!taken.has(`${gx},${gy}`)) ring.push({ gx, gy, d: Math.hypot(fx - gx, fy - gy) });
      }
      if (ring.length) { ring.sort((a, b) => a.d - b.d); best = ring[0]; found = true; }
    }
    taken.add(`${best.gx},${best.gy}`);
    cell.set(n.id, best);
  }

  // 2. Column widths and row depths from the biggest model in each. Empty columns and rows are dropped,
  //    so the diagram stays compact (and therefore large on screen).
  const colW = new Map<number, number>(), rowD = new Map<number, number>();
  for (const n of solids) {
    const c = cell.get(n.id)!, f = footprint(n);
    colW.set(c.gx, Math.max(colW.get(c.gx) ?? 0, f.w));
    rowD.set(c.gy, Math.max(rowD.get(c.gy) ?? 0, f.d));
  }
  const place = (size: Map<number, number>) => {
    const at = new Map<number, number>();
    const gs = [...size.keys()].sort((a, b) => a - b);
    let pos = 0, prev = 0;
    gs.forEach((g, i) => {
      const s = size.get(g)!;
      pos = i === 0 ? 0 : pos + prev / 2 + GAP + s / 2;
      at.set(g, pos);
      prev = s;
    });
    const mid = (at.get(gs[0])! + at.get(gs[gs.length - 1])!) / 2;
    for (const [g, v] of at) at.set(g, Math.round((v - mid) * 100) / 100);
    return at;
  };
  const X = place(colW), Y = place(rowD);

  const nodes: SceneNode[] = lesson.nodes.map((n) => {
    if (n.shape === "zone") return n;
    const c = cell.get(n.id)!;
    return { ...n, x: X.get(c.gx)!, y: Y.get(c.gy)! };
  });

  // 3. Zones: a floor rectangle around their members' footprints.
  const out = nodes.map((n) => {
    if (n.shape !== "zone") return n;
    const members = nodes.filter((m) => memberOf.get(m.id) === n.id);
    if (members.length === 0) return n;
    const x0 = Math.min(...members.map((m) => m.x - footprint(m).w / 2)) - ZONE_PAD;
    const x1 = Math.max(...members.map((m) => m.x + footprint(m).w / 2)) + ZONE_PAD;
    const y0 = Math.min(...members.map((m) => m.y - footprint(m).d / 2)) - ZONE_PAD;
    const y1 = Math.max(...members.map((m) => m.y + footprint(m).d / 2)) + ZONE_PAD;
    return { ...n, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, members: members.map((m) => m.id) };
  });

  return { ...lesson, nodes: out };
}
