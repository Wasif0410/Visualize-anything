import type { ReactNode } from "react";
import type { Tone } from "../types";
import { P, r2, rounded, type Pt } from "./iso";

/**
 * Drawing primitives built exactly the way the reference builds its objects:
 *   1. soft shadow: the outline, blurred, low opacity, nudged down
 *   2. the whole outline filled with the side gradient
 *   3. a 5% darker wash on the right face
 *   4. the top face with the top gradient
 *   5. a soft white glow on the top face (blurred)
 *   6. a bright white rim just under the top face's front edges, a faint dark line under it
 *   7. one ink outline around the whole outline (no inner edges)
 */

export const INK = "#211e1b";

/** Gradient pairs (top a→b, side a→b) per colour. Measured from the reference, extended for our tones. */
export const TONE: Record<Tone | "slab" | "store" | "paper" | "metal" | "gold", { top: [string, string]; side: [string, string]; ink: string }> = {
  blue: { top: ["#dfebf9", "#cde0f5"], side: ["#bcd3ef", "#a9c5e8"], ink: "#1f4f86" },
  green: { top: ["#e2f2d7", "#d1e9c2"], side: ["#c3e1b2", "#b3d79f"], ink: "#24521c" },
  amber: { top: ["#fee6cc", "#fcd4ad"], side: ["#f9c697", "#f3b47f"], ink: "#7a4a07" },
  violet: { top: ["#f2eaf9", "#e6dbf4"], side: ["#d9cbef", "#cbbae6"], ink: "#4d3486" },
  lime: { top: ["#fff3d6", "#fee7b8"], side: ["#fcdb9c", "#f6cd82"], ink: "#6d4a0c" },
  teal: { top: ["#ddf3f1", "#c9ebe7"], side: ["#b1e0da", "#9dd4cd"], ink: "#145e57" },
  rose: { top: ["#fde8ea", "#f9d6db"], side: ["#f3c3ca", "#eaafb9"], ink: "#852231" },
  slate: { top: ["#f1efec", "#e6e2dc"], side: ["#dcd7cf", "#cfc9bf"], ink: "#3a3631" },
  slab: { top: ["#f7f0e7", "#f0e7dc"], side: ["#ece2d5", "#e3d7c8"], ink: "#3b3631" },
  store: { top: ["#f6f1fa", "#ece4f4"], side: ["#e2d8ee", "#d6c9e6"], ink: "#4d3486" },
  paper: { top: ["#fdfbf7", "#f6f1ea"], side: ["#ece5da", "#e2d9cc"], ink: "#3a3631" },
  metal: { top: ["#f2efeb", "#e6e1db"], side: ["#d9d3cb", "#cbc4ba"], ink: "#3a3631" },
  gold: { top: ["#fdf0c4", "#f8e09a"], side: ["#f2cd6a", "#e8bb4c"], ink: "#6d4a0c" },
};
export type Material = keyof typeof TONE;

/** Gradients and blur filters every model uses. Render once inside the scene's <svg>. */
export function Defs() {
  return (
    <defs>
      {(Object.keys(TONE) as Material[]).map((k) => (
        <g key={k}>
          <linearGradient id={`g-${k}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={TONE[k].top[0]} />
            <stop offset="1" stopColor={TONE[k].top[1]} />
          </linearGradient>
          <linearGradient id={`g-${k}-side`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={TONE[k].side[0]} />
            <stop offset="1" stopColor={TONE[k].side[1]} />
          </linearGradient>
        </g>
      ))}
      <linearGradient id="g-screen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#E3D6F3" />
        <stop offset="1" stopColor="#C9B5E6" />
      </linearGradient>
      <linearGradient id="g-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0.0" />
        <stop offset="0.22" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#4b2f6b" stopOpacity="0.12" />
      </linearGradient>
      <filter id="blur-sm" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
      <filter id="blur-md" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4" /></filter>
      <filter id="blur-lg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6.5" /></filter>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1.5 1.5 L8.5 5 L1.5 8.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </marker>
      <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1.5 1.5 L8.5 5 L1.5 8.5" fill="none" stroke="#b0a698" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </marker>
    </defs>
  );
}

/** Corner points of a box on the floor. x/y are floor units (cells), z and h are px. */
export function boxPoints(cx: number, cy: number, w: number, d: number, h: number, z = 0) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
  return {
    back: P(x0, y0, z + h), right: P(x1, y0, z + h), front: P(x1, y1, z + h), left: P(x0, y1, z + h),
    rightB: P(x1, y0, z), frontB: P(x1, y1, z), leftB: P(x0, y1, z),
  };
}

/**
 * A rounded isometric box (the reference's block and slab), drawn with the
 * seven-layer technique above. Children are drawn on top (icons, labels, detail).
 */
export function IsoBox({ cx = 0, cy = 0, w, d, h, z = 0, mat, radius = 9, outline = 1.9, shadow = 0.07, rim = true, children }: {
  cx?: number; cy?: number;
  /** Footprint in floor cells. */
  w: number; d: number;
  /** Height in px. */
  h: number;
  /** Raise the whole box (px). */
  z?: number;
  mat: Material;
  radius?: number;
  outline?: number;
  /** Shadow opacity (0 = none). */
  shadow?: number;
  rim?: boolean;
  children?: ReactNode;
}) {
  const p = boxPoints(cx, cy, w, d, h, z);
  const sil = [p.back, p.right, p.rightB, p.frontB, p.leftB, p.left];
  const silD = rounded(sil, radius);
  const topR = Math.min(radius, h > 12 ? radius : radius * 0.8) * 1.1;
  const topD = rounded([p.back, p.right, p.front, p.left], topR);
  const rightD = rounded([p.front, p.right, p.rightB, p.frontB], [radius * 0.6, radius, radius, radius]);
  // Soft glow: the top face, flattened toward its back half.
  const c = { x: (p.back.x + p.front.x) / 2, y: (p.back.y + p.front.y) / 2 };
  const glow = [p.back, p.right, p.front, p.left].map((q) => ({ x: q.x, y: c.y - 3 + (q.y - c.y) * 0.75 }));
  const rimD = rounded([p.left, p.front, p.right], topR, false);
  const ink = mat === "slab" ? "#3b3631" : INK;
  return (
    <g>
      {shadow > 0 && <path d={silD} transform={`translate(0 ${r2(Math.max(6, h * 0.2))})`} fill="#6b5236" opacity={shadow} filter="url(#blur-lg)" />}
      <path d={silD} fill={`url(#g-${mat}-side)`} />
      <path d={rightD} fill="#3a2a14" opacity={0.05} />
      <path d={topD} fill={`url(#g-${mat}-top)`} />
      <path d={rounded(glow, topR)} fill="#fff" opacity={0.22} filter="url(#blur-sm)" />
      {rim && <path d={rimD} transform="translate(0 1.4)" fill="none" stroke="#fff" strokeOpacity={0.75} strokeWidth={1.6} strokeLinecap="round" />}
      {rim && <path d={rimD} transform="translate(0 3.4)" fill="none" stroke="#5a4123" strokeOpacity={0.07} strokeWidth={2.4} strokeLinecap="round" />}
      <path d={silD} fill="none" stroke={ink} strokeWidth={mat === "slab" ? 1.5 : outline} strokeLinejoin="round" />
      {children}
    </g>
  );
}

/** A plain flat-shaded box (three flat faces + outline), for small parts like a laptop base. */
export function FlatBox({ cx = 0, cy = 0, w, d, h, z = 0, top, left, right, outline = 1.4, radius = 3 }: {
  cx?: number; cy?: number; w: number; d: number; h: number; z?: number;
  top: string; left: string; right: string; outline?: number; radius?: number;
}) {
  const p = boxPoints(cx, cy, w, d, h, z);
  const sil = [p.back, p.right, p.rightB, p.frontB, p.leftB, p.left];
  return (
    <g>
      <path d={rounded([p.left, p.front, p.frontB, p.leftB], radius)} fill={left} />
      <path d={rounded([p.front, p.right, p.rightB, p.frontB], radius)} fill={right} />
      <path d={rounded([p.back, p.right, p.front, p.left], radius)} fill={top} />
      <path d={rounded(sil, radius)} fill="none" stroke={INK} strokeWidth={outline} strokeLinejoin="round" />
    </g>
  );
}

/** A standing cylinder (the reference's database): body, sheen, top, highlight arc, outline. */
export function Cylinder({ cx = 0, cy = 0, r, h, z = 0, mat, shadow = 0.06 }: {
  cx?: number; cy?: number;
  /** Radius in px (screen), ellipse ry = r / 2. */
  r: number; h: number; z?: number; mat: Material; shadow?: number;
}) {
  const c = P(cx, cy, z);
  const ry = r / 2;
  const topY = c.y - h;
  const body = `M${r2(c.x - r)},${r2(topY)} V${r2(c.y)} A${r},${ry} 0 0 0 ${r2(c.x + r)},${r2(c.y)} V${r2(topY)} Z`;
  return (
    <g>
      {shadow > 0 && <ellipse cx={c.x} cy={c.y + ry * 0.55 + 4} rx={r * 1.09} ry={ry * 1.06} fill="#6b5236" opacity={shadow} filter="url(#blur-md)" />}
      <path d={body} fill={`url(#g-${mat}-side)`} />
      <path d={body} fill="url(#g-sheen)" />
      <ellipse cx={c.x} cy={topY} rx={r} ry={ry} fill={`url(#g-${mat}-top)`} />
      <path d={`M${r2(c.x - r + 3)},${r2(topY + 2.5)} A${r - 3},${ry - 2} 0 0 0 ${r2(c.x + r - 3)},${r2(topY + 2.5)}`} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.4} />
      <path d={body.replace(" Z", "")} fill="none" stroke={INK} strokeWidth={1.9} strokeLinejoin="round" />
      <ellipse cx={c.x} cy={topY} rx={r} ry={ry} fill="none" stroke={INK} strokeWidth={1.9} />
    </g>
  );
}

/** Soft contact shadow under something resting on a surface. */
export function SoftShadow({ points, opacity = 0.14, dy = 3 }: { points: Pt[]; opacity?: number; dy?: number }) {
  return <path d={rounded(points, 6)} transform={`translate(0 ${dy})`} fill="#6b5236" opacity={opacity} filter="url(#blur-sm)" />;
}

/**
 * A flat 2D shape given thickness (a shield, a speech bubble, a key, a cloud).
 * `d` is drawn under `transform` (e.g. a face's transform, or none for a
 * screen-facing shape); the shape is repeated toward the back by `depth`
 * screen px so it reads as a solid cut-out, then the front gets the top
 * gradient, a soft white rim and the ink outline.
 */
export function Extrude({ d, transform, depth = { x: -6, y: -3 }, mat, outline = 1.8, children }: {
  d: string; transform?: string; depth?: Pt; mat: Material; outline?: number; children?: ReactNode;
}) {
  const steps = Math.max(2, Math.ceil(Math.hypot(depth.x, depth.y)));
  const layers = [];
  for (let i = steps; i >= 1; i--) {
    const k = i / steps;
    layers.push(
      <g key={i} transform={`translate(${r2(depth.x * k)} ${r2(depth.y * k)})`}>
        <path d={d} transform={transform} fill={`url(#g-${mat}-side)`} stroke={i === steps ? INK : "none"} strokeWidth={outline} strokeLinejoin="round" />
      </g>,
    );
  }
  return (
    <g>
      {layers}
      <path d={d} transform={transform} fill={`url(#g-${mat}-top)`} />
      <g transform="translate(0.8 1.2)"><path d={d} transform={transform} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.4} /></g>
      <path d={d} transform={transform} fill="none" stroke={INK} strokeWidth={outline} strokeLinejoin="round" />
      {children}
    </g>
  );
}

/** Gentle up-and-down bob for things that float (a cloud, an envelope in flight). */
export function Float({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return <g className="sfloat" style={{ animationDelay: `${delay}s` }}>{children}</g>;
}
