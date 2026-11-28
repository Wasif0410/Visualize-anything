import type { SceneNode, Tone } from "../../types";
import type { ModelKind } from "../../lib/modelKind";
import { faceLeft, faceRight, faceTop } from "../iso";
import { Extrude, Float, FlatBox, INK, IsoBox } from "../prims";

/**
 * DEVICE MODELS: phones, screens, cards, paper and the like. Every model draws
 * around floor (0, 0) and follows content/MODELS.md.
 */

const toneOf = (n: SceneNode, fallback: Tone): Tone => n.tone ?? fallback;

const BEZEL = "#3D3935";
const SCREEN = "#f7f3ee";
const CREAM = "#fdfbf7";
const LINE = "#d8d0c4";
const INK_DARK = "#3a3631";
const METAL = { top: "#e6e1db", left: "#cfc8c0", right: "#bdb5aa" };
const DARK = { top: "#4a4540", left: "#3a3631", right: "#2f2b27" };

/** A cream slab the model stands on. */
function Slab({ w, d, h = 12 }: { w: number; d: number; h?: number }) {
  return <IsoBox w={w} d={d} h={h} mat="slab" radius={10} shadow={0.15} />;
}

/** Closed rounded-rectangle path in face space (for Extrude). */
function rrect(w: number, h: number, r: number): string {
  return `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
}

/* ------------------------------------------------------------ phone */

export function Phone({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "violet");
  const f = faceRight(0.05, 0, 0.16, 0.62, 12, 58);
  const W = f.width, H = f.height;
  return (
    <g>
      <Slab w={1.1} d={1.1} />
      <IsoBox cx={0.05} w={0.16} d={0.62} h={58} z={12} mat="slate" radius={4} />
      <g transform={f.transform}>
        <rect x={2} y={2} width={W - 4} height={H - 4} rx={3} fill={BEZEL} />
        <rect x={4.5} y={4.5} width={W - 9} height={H - 9} rx={2} fill={SCREEN} />
        <rect x={4.5} y={4.5} width={W - 9} height={7} rx={2} fill={`url(#g-${tone}-side)`} />
        <rect x={7} y={17} width={17} height={6.5} rx={3.25} fill={`url(#g-${tone}-top)`} stroke={INK} strokeWidth={0.7} />
        <rect x={12} y={27} width={16} height={6.5} rx={3.25} fill="#ece5da" stroke={INK} strokeWidth={0.7} />
        <rect x={W / 2 - 6} y={H - 9} width={12} height={2} rx={1} fill={INK} opacity={0.35} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ website */

export function Website({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "blue");
  const f = faceRight(-0.35, 0, 0.14, 1.15, 12, 78);
  const W = f.width;
  const lineW = W - 12;
  return (
    <g>
      <Slab w={1.4} d={1.4} />
      <IsoBox cx={-0.35} w={0.14} d={1.15} h={78} z={12} mat="paper" radius={4} />
      <g transform={f.transform}>
        <rect x={3} y={3} width={W - 6} height={9} rx={2.5} fill="#ebe5dc" />
        {[["#E5534B", 9], ["#EFB041", 14], ["#7FC278", 19]].map(([c, x]) => (
          <circle key={c as string} cx={x as number} cy={7.5} r={1.4} fill={c as string} />
        ))}
        <rect x={24} y={5} width={W - 32} height={5} rx={2.5} fill={CREAM} />
        <rect x={6} y={16} width={lineW} height={20} rx={3} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.7} />
        <rect x={6} y={41} width={lineW * 0.8} height={4} rx={2} fill={INK_DARK} opacity={0.7} />
        <rect x={6} y={47} width={lineW * 0.5} height={4} rx={2} fill={INK_DARK} opacity={0.7} />
        <rect x={6} y={54} width={lineW} height={2.6} rx={1.3} fill={LINE} />
        <rect x={6} y={58.5} width={lineW} height={2.6} rx={1.3} fill={LINE} />
        <rect x={6} y={63} width={lineW * 0.7} height={2.6} rx={1.3} fill={LINE} />
        <rect x={6} y={68.5} width={22} height={6} rx={3} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.8} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ dashboard */

export function Dashboard({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "teal");
  const f = faceRight(-0.05, 0, 0.12, 1.2, 34, 60);
  const W = f.width, H = f.height;
  const bars = [6, 10, 14, 18, 22];
  const points: [number, number][] = [[9, 25], [19, 21], [29, 23], [39, 18], [49, 20], [58, 16]];
  return (
    <g>
      <Slab w={1.4} d={1.4} />
      <FlatBox w={0.5} d={0.5} h={4} z={12} top={METAL.top} left={METAL.left} right={METAL.right} />
      <IsoBox w={0.1} d={0.1} h={20} z={16} mat="metal" radius={2} />
      <IsoBox cx={-0.05} w={0.12} d={1.2} h={60} z={34} mat="slate" radius={4}>
        <g transform={f.transform}>
          <rect x={2} y={2} width={W - 4} height={H - 4} rx={3} fill={BEZEL} />
          <rect x={5} y={5} width={W - 10} height={H - 10} rx={2} fill={SCREEN} />
          <rect x={9} y={9} width={15} height={7} rx={2} fill={`url(#g-${tone}-top)`} stroke={INK} strokeWidth={0.6} />
          {bars.map((bh, i) => (
            <rect key={i} x={12 + i * 9.5} y={50 - bh} width={6} height={bh} rx={1.5} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.8} />
          ))}
          <rect x={9} y={50} width={W - 18} height={0.8} fill={INK} opacity={0.25} />
          <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" />
          {points.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.6} fill={CREAM} stroke={INK} strokeWidth={0.9} />
          ))}
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ container */

/** Vertical corrugation ribs every 6 px across a face of width W. */
const ribs = (W: number) =>
  Array.from({ length: Math.floor(W / 6) }, (_, i) => (i + 1) * 6).filter((x) => x < W - 2);

export function Container({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "blue");
  const fr = faceRight(0, 0, 1.2, 1.6, 8, 50);
  const fl = faceLeft(0, 0, 1.2, 1.6, 8, 50);
  const corners: [number, number][] = [[0.54, -0.74], [-0.54, 0.74], [0.54, 0.74]];
  return (
    <g>
      {corners.map(([x, y]) => (
        <FlatBox key={`${x},${y}`} cx={x} cy={y} w={0.12} d={0.12} h={8} z={0} top={DARK.top} left={DARK.left} right={DARK.right} />
      ))}
      <IsoBox w={1.2} d={1.6} h={50} z={8} mat={tone} radius={4}>
        <g transform={fr.transform}>
          {ribs(fr.width).map((x) => (
            <line key={x} x1={x} y1={5} x2={x} y2={45} stroke={INK} opacity={0.18} strokeWidth={1} />
          ))}
        </g>
        <g transform={fl.transform}>
          {ribs(fl.width).map((x) => (
            <line key={x} x1={x} y1={5} x2={x} y2={45} stroke={INK} opacity={0.18} strokeWidth={1} />
          ))}
          {[5, 35.2].map((dx) => (
            <rect key={dx} x={dx} y={5} width={27} height={40} rx={1} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={1} />
          ))}
          {[12, 25, 42, 55].map((bx) => (
            <g key={bx}>
              <line x1={bx} y1={9} x2={bx} y2={41} stroke={INK} strokeWidth={1.4} />
              <rect x={bx - 1.5} y={22} width={3} height={6} rx={1} fill={METAL.top} stroke={INK} strokeWidth={0.8} />
            </g>
          ))}
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ papers */

export function Papers({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "slate");
  const f = faceTop(0.03, -0.03, 0.9, 1.05, 18, 4);
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const s = i % 2 === 0 ? 1 : -1;
        return (
          <IsoBox
            key={i}
            cx={0.03 * s}
            cy={-0.03 * s}
            w={0.9}
            d={1.05}
            h={4}
            z={i * 4.5}
            mat="paper"
            radius={3}
            rim={false}
            shadow={i === 0 ? 0.1 : 0}
            outline={1.3}
          />
        );
      })}
      <g transform={f.transform}>
        <rect x={8} y={8} width={30} height={4} rx={2} fill={INK_DARK} opacity={0.7} />
        {[17, 23, 29, 35, 41].map((y, i) => (
          <rect key={y} x={8} y={y} width={i === 4 ? 22 : 34} height={2.4} rx={1.2} fill={LINE} />
        ))}
        <circle cx={40} cy={50} r={4.5} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.8} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ checks */

export function Checks({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "green");
  const f = faceRight(-0.15, 0, 0.1, 0.95, 12, 70);
  const W = f.width, H = f.height;
  const rows = [22, 33, 44, 55];
  return (
    <g>
      <Slab w={1.2} d={1.2} />
      <IsoBox cx={-0.15} w={0.1} d={0.95} h={70} z={12} mat="amber" radius={4}>
        <g transform={f.transform}>
          <rect x={5} y={5} width={W - 10} height={H - 10} rx={2} fill={CREAM} stroke={INK} strokeWidth={0.8} />
          <rect x={W / 2 - 8} y={1} width={16} height={9} rx={2} fill={METAL.top} stroke={INK} strokeWidth={1} />
          {rows.map((y, i) => {
            const done = i < 3;
            return (
              <g key={y}>
                <circle cx={13} cy={y} r={4.5} fill={done ? `url(#g-${tone}-side)` : CREAM} stroke={INK} strokeWidth={0.9} />
                {done && (
                  <path
                    d={`M${13 - 2.2},${y + 0.2} L${13 - 0.6},${y + 1.8} L${13 + 2.4},${y - 1.8}`}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <rect x={22} y={y - 1.5} width={20} height={3} rx={1.5} fill={LINE} />
              </g>
            );
          })}
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ credit card */

export function CreditCard({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "violet");
  const f = faceRight(0, 0, 0.07, 1.1, 16, 40);
  const numberGroups = [7, 18, 29, 40];
  return (
    <g>
      <Slab w={1.2} d={1.2} />
      <FlatBox w={0.3} d={0.6} h={4} z={12} top={METAL.top} left={METAL.left} right={METAL.right} />
      <IsoBox w={0.07} d={1.1} h={40} z={16} mat={tone} radius={6}>
        <g transform={f.transform}>
          <rect x={7} y={6} width={11} height={9} rx={2} fill="url(#g-gold-top)" stroke={INK} strokeWidth={0.8} />
          <path d="M7,10.5 H18 M7,13.5 H18" stroke={INK} strokeWidth={0.6} fill="none" />
          {numberGroups.map((x0) =>
            [0, 3.2, 6.4, 9.6].map((dx) => (
              <circle key={`${x0}-${dx}`} cx={x0 + dx} cy={21} r={1.3} fill={INK} opacity={0.35} />
            )),
          )}
          <rect x={7} y={30} width={18} height={2.4} rx={1.2} fill={INK} opacity={0.35} />
          <circle cx={42} cy={31} r={5} fill="url(#g-amber-top)" stroke={INK} strokeWidth={0.7} />
          <circle cx={48} cy={31} r={5} fill="url(#g-rose-top)" stroke={INK} strokeWidth={0.7} />
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ receipt */

export function Receipt({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "lime");
  const f = faceRight(0, 0, 0.05, 0.75, 14, 64);
  // 42 x 64 sheet with a zigzag bottom edge (6 teeth).
  let zig = "M0,0 H42 V64";
  for (let k = 0; k < 6; k++) zig += ` L${42 - 7 * k - 3.5},59 L${42 - 7 * (k + 1)},64`;
  zig += " Z";
  return (
    <g>
      <Slab w={1.2} d={1.2} />
      <Extrude d={zig} transform={f.transform} mat="paper" depth={{ x: -3, y: -1.5 }} />
      <g transform={f.transform}>
        <rect x={8} y={8} width={26} height={4} rx={2} fill={INK_DARK} opacity={0.8} />
        {[17, 22, 27, 32].map((y, i) => (
          <rect key={y} x={8} y={y} width={i === 3 ? 18 : 26} height={2.2} rx={1.1} fill={LINE} />
        ))}
        <path d="M8,38 H34" stroke={INK} strokeWidth={0.6} strokeDasharray="2 2" opacity={0.5} fill="none" />
        <rect x={8} y={43} width={26} height={4.5} rx={2} fill={INK_DARK} opacity={0.95} />
        <circle cx={30} cy={54} r={4.5} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.8} />
        <path d="M27.8,54.2 L29.4,55.8 L32.4,52.2" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ envelope */

export function Envelope({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "rose");
  const f = faceRight(0, 0, 0.06, 0.95, 26, 36);
  const W = f.width, H = f.height;
  return (
    <g>
      <Slab w={1.2} d={1.2} h={10} />
      <ellipse cx={2} cy={-10} rx={30} ry={8} transform="rotate(-26.6 2 -10)" fill="#6b5236" opacity={0.15} filter="url(#blur-sm)" />
      <Float>
        <path d="M-52,-34 H-38 M-47,-22 H-35"stroke={INK} strokeOpacity={0.35} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        <Extrude d={rrect(W, H, 3)} transform={f.transform} mat="paper" />
        <g transform={f.transform}>
          <path d={`M0,0 L${W / 2},20 L${W},0`} fill="none" stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          <rect x={38} y={20} width={9} height={11} rx={1} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.7} />
        </g>
      </Float>
    </g>
  );
}

/* ------------------------------------------------------------ bubble */

export function Bubble({ n }: { n: SceneNode }) {
  const tone = toneOf(n, "rose");
  // Speech bubble centred on P(0, 0, 50) = (0, -50), screen-facing.
  const x0 = -27, x1 = 27, y0 = -68, y1 = -32;
  const shape = `M${x0 + 12},${y0} H${x1 - 12} Q${x1},${y0} ${x1},${y0 + 12} V${y1 - 12} Q${x1},${y1} ${x1 - 12},${y1} H${x0 + 18} L${x0 + 8},${y1 + 10} L${x0 + 12},${y1} Q${x0},${y1} ${x0},${y1 - 12} V${y0 + 12} Q${x0},${y0} ${x0 + 12},${y0} Z`;
  return (
    <g>
      <Slab w={1.2} d={1.2} h={10} />
      <ellipse cx={0} cy={-10} rx={26} ry={8} fill="#6b5236" opacity={0.15} filter="url(#blur-sm)" />
      <Float delay={0.6}>
        <Extrude d={shape} mat={tone} depth={{ x: -5, y: -3 }}>
          {[-12, 0, 12].map((x) => (
            <circle key={x} cx={x} cy={-50} r={3} fill={INK} />
          ))}
        </Extrude>
      </Float>
    </g>
  );
}

/* ------------------------------------------------------------ registry */

/** Models owned by this file. Each draws around floor (0, 0); see content/MODELS.md. */
export const DEVICE_MODELS: Partial<Record<ModelKind, (p: { n: SceneNode }) => React.JSX.Element>> = {
  phone: Phone,
  website: Website,
  dashboard: Dashboard,
  container: Container,
  papers: Papers,
  checks: Checks,
  creditcard: CreditCard,
  receipt: Receipt,
  envelope: Envelope,
  bubble: Bubble,
};
