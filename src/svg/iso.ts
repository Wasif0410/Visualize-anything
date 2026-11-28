/**
 * 2:1 isometric projection (the reference's grid): one floor cell is a diamond
 * 112 px wide and 56 px tall. Floor x runs toward the screen's lower right,
 * floor y toward its lower left, z is height in px.
 */
export const U = 56;

export interface Pt { x: number; y: number }

export function P(x: number, y: number, z = 0): Pt {
  return { x: (x - y) * U, y: (x + y) * (U / 2) - z };
}

export const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * SVG transforms that lay flat 2D drawings (rects, icons, text) onto the faces
 * of the iso world, as the reference does. 1 unit in the drawing = 1 px along
 * the face.
 *   top face:          drawing x → floor x, drawing y → floor y
 *   left face (+y):    drawing x → floor x, drawing y → down
 *   right face (+x):   drawing x → −floor y (left to right on screen), drawing y → down
 */
export function topPlane(origin: Pt): string {
  // per px along floor x: (+1, +0.5); per px along floor y: (−1, +0.5)
  return `matrix(1 0.5 -1 0.5 ${r2(origin.x)} ${r2(origin.y)})`;
}
export function leftPlane(origin: Pt): string {
  return `matrix(1 0.5 0 1 ${r2(origin.x)} ${r2(origin.y)})`;
}
export function rightPlane(origin: Pt): string {
  return `matrix(1 -0.5 0 1 ${r2(origin.x)} ${r2(origin.y)})`;
}

/** Closed path through points with rounded corners (quadratic, like the reference). */
export function rounded(points: Pt[], radius: number | number[], close = true): string {
  const n = points.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const rad = Array.isArray(radius) ? radius[i] : radius;
    if (!close && (i === 0 || i === n - 1)) {
      d += `${i === 0 ? "M" : "L"}${r2(p1.x)},${r2(p1.y)} `;
      continue;
    }
    const p0 = points[(i - 1 + n) % n];
    const p2 = points[(i + 1) % n];
    const a = toward(p1, p0, rad);
    const b = toward(p1, p2, rad);
    d += `${i === 0 ? "M" : "L"}${r2(a.x)},${r2(a.y)} Q${r2(p1.x)},${r2(p1.y)} ${r2(b.x)},${r2(b.y)} `;
  }
  return close ? d + "Z" : d.trim();
}

function toward(from: Pt, to: Pt, dist: number): Pt {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const k = Math.min(dist, len / 2.1) / len;
  return { x: from.x + dx * k, y: from.y + dy * k };
}

export const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/**
 * The drawable faces of a box, ready for flat detail. Each returns the SVG
 * transform plus the face's size in px; draw inside it with 0 ≤ x ≤ width,
 * 0 ≤ y ≤ height (y down). Box: centre (cx, cy), footprint w × d cells,
 * bottom at z px, height h px.
 *   faceRight: the face toward the screen's lower right (floor +x side)
 *   faceLeft:  the face toward the screen's lower left (floor +y side)
 *   faceTop:   the top face (x along floor x, y along floor y)
 */
export interface Face { transform: string; width: number; height: number }
export function faceRight(cx: number, cy: number, w: number, d: number, z: number, h: number): Face {
  return { transform: rightPlane(P(cx + w / 2, cy + d / 2, z + h)), width: d * U, height: h };
}
export function faceLeft(cx: number, cy: number, w: number, d: number, z: number, h: number): Face {
  return { transform: leftPlane(P(cx - w / 2, cy + d / 2, z + h)), width: w * U, height: h };
}
export function faceTop(cx: number, cy: number, w: number, d: number, z: number, h: number): Face {
  return { transform: topPlane(P(cx - w / 2, cy - d / 2, z + h)), width: w * U, height: d * U };
}
