import type { SceneNode } from "../../types";
import type { ModelKind } from "../../lib/modelKind";
import { SceneIcon } from "../../scene/icons";
import { P, faceLeft, faceRight, faceTop } from "../iso";
import { Cylinder, Extrude, FlatBox, Float, INK, IsoBox, type Material } from "../prims";

/* ------------------------------------------------------------ shield */

const SHIELD = "M0,8 Q25.2,-1 50.4,8 L50.4,30 Q50.4,54 25.2,66 Q0,54 0,30 Z";

function Shield({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "green";
  const f = faceRight(0, 0, 0.1, 0.9, 18, 66);
  return (
    <g>
      <IsoBox w={1.2} d={1.2} h={12} mat="slab" radius={10} shadow={0.15} />
      <Extrude d={SHIELD} transform={f.transform} mat={tone}>
        <g transform={f.transform}>
          <path d={SHIELD} transform="translate(25.2 33) scale(0.72) translate(-25.2 -33)" fill={`url(#g-${tone}-top)`} stroke={INK} strokeOpacity={0.5} strokeWidth={0.9} />
          <path d="M16,34 L23,41 L35,28" fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </Extrude>
    </g>
  );
}

/* ------------------------------------------------------------ bank */

function Bank({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "amber";
  const cols: [number, number][] = [[0.45, -0.35], [0.45, 0], [0.45, 0.35], [0.1, 0.45], [-0.3, 0.45]];
  cols.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const apex = P(0, 0, 83);
  const L = P(-0.6, 0.6, 63);
  const F = P(0.6, 0.6, 63);
  const R = P(0.6, -0.6, 63);
  const leftTri = `M${L.x},${L.y} L${F.x},${F.y} L${apex.x},${apex.y} Z`;
  const rightTri = `M${F.x},${F.y} L${R.x},${R.y} L${apex.x},${apex.y} Z`;
  const coin = { x: (L.x + F.x + apex.x) / 3, y: (L.y + F.y + apex.y) / 3 };
  return (
    <g>
      <IsoBox w={1.3} d={1.3} h={8} mat="slab" radius={7} shadow={0.15} />
      <IsoBox w={1.15} d={1.15} h={6} z={8} mat="paper" radius={5} />
      <IsoBox w={0.85} d={0.85} h={40} z={14} mat="paper" radius={4} />
      {cols.map(([cx, cy], i) => (
        <Cylinder key={i} cx={cx} cy={cy} r={5.5} h={40} z={14} mat="paper" shadow={0} />
      ))}
      <IsoBox w={1.2} d={1.2} h={9} z={54} mat={tone} radius={5} />
      <path d={leftTri} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={rightTri} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={rightTri} fill="#3a2a14" opacity={0.05} />
      <circle cx={coin.x} cy={coin.y} r={7} fill="url(#g-gold-top)" stroke={INK} strokeWidth={1} />
    </g>
  );
}

/* ------------------------------------------------------------ vault */

function Vault({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "amber";
  const fr = faceRight(0, 0, 1, 1, 6, 64);
  const fl = faceLeft(0, 0, 1, 1, 6, 64);
  const spokes = [0, 60, 120].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { dx: 10 * Math.cos(a), dy: 10 * Math.sin(a) };
  });
  const keypad = [18, 25, 32];
  return (
    <g>
      {[[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]].map(([cx, cy], i) => (
        <FlatBox key={i} cx={cx} cy={cy} w={0.12} d={0.12} h={6} z={0} top="#e6e1db" left="#cfc8c0" right="#bdb5aa" outline={1.2} radius={1} />
      ))}
      <IsoBox w={1} d={1} h={64} z={6} mat="metal" radius={6}>
        <g transform={fr.transform}>
          <circle cx={28} cy={32} r={19} fill="url(#g-metal-top)" stroke={INK} strokeWidth={1.6} />
          <circle cx={28} cy={32} r={13} fill="none" stroke={INK} strokeWidth={0.8} />
          {spokes.map((s, i) => (
            <g key={i}>
              <line x1={28 - s.dx} y1={32 - s.dy} x2={28 + s.dx} y2={32 + s.dy} stroke={INK} strokeWidth={2} strokeLinecap="round" />
              <circle cx={28 - s.dx} cy={32 - s.dy} r={2} fill="#e6e1db" stroke={INK} strokeWidth={0.8} />
              <circle cx={28 + s.dx} cy={32 + s.dy} r={2} fill="#e6e1db" stroke={INK} strokeWidth={0.8} />
            </g>
          ))}
          <circle cx={28} cy={32} r={3.5} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.9} />
          <rect x={3.5} y={20} width={5} height={7} rx={1} fill="url(#g-metal-side)" stroke={INK} strokeWidth={1} />
          <rect x={3.5} y={37} width={5} height={7} rx={1} fill="url(#g-metal-side)" stroke={INK} strokeWidth={1} />
        </g>
        <g transform={fl.transform}>
          {keypad.flatMap((x) => keypad.map((y) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={5} height={5} rx={0.8} fill="#fdfbf7" stroke={INK} strokeWidth={0.6} />
          )))}
          <rect x={0} y={50} width={56} height={5} fill={`url(#g-${tone}-side)`} />
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ coins */

function Coins({ n }: { n: SceneNode }) {
  const mat: Material = n.tone ?? "gold";
  const stacks = [
    { x: -0.25, y: -0.2, count: 5 },
    { x: 0.22, y: -0.22, count: 3 },
    { x: 0, y: 0.25, count: 4 },
  ];
  stacks.sort((a, b) => a.x + a.y - (b.x + b.y));
  const step = 5.2, coinH = 5;
  return (
    <g>
      {stacks.map((s, si) => {
        const top = P(s.x, s.y, (s.count - 1) * step + coinH);
        return (
          <g key={si}>
            {Array.from({ length: s.count }, (_, i) => (
              <Cylinder key={i} cx={s.x} cy={s.y} r={15} h={coinH} z={i * step} mat={mat} shadow={i === 0 ? 0.08 : 0} />
            ))}
            <ellipse cx={top.x} cy={top.y} rx={10} ry={5} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.45} />
          </g>
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------ ledger */

function Book({ cx = 0, cy = 0, z, mat, label = false, shadow = 0.07 }: {
  cx?: number; cy?: number; z: number; mat: Material; label?: boolean; shadow?: number;
}) {
  const pr = faceRight(cx, cy, 0.9, 1.04, z + 3, 9);
  const pl = faceLeft(cx, cy, 0.9, 1.04, z + 3, 9);
  const tf = faceTop(cx, cy, 0.95, 1.1, z + 12, 3);
  const lines = [2, 4, 6, 8];
  return (
    <g>
      <IsoBox cx={cx} cy={cy} w={0.95} d={1.1} h={3} z={z} mat={mat} radius={3} shadow={shadow} />
      <IsoBox cx={cx} cy={cy} w={0.9} d={1.04} h={9} z={z + 3} mat="paper" radius={2} rim={false} shadow={0}>
        <g transform={pr.transform}>
          {lines.map((y) => <line key={y} x1={2} x2={pr.width - 2} y1={y} y2={y} stroke="#cfc6b8" strokeWidth={0.7} />)}
        </g>
        <g transform={pl.transform}>
          {lines.map((y) => <line key={y} x1={2} x2={pl.width - 2} y1={y} y2={y} stroke="#cfc6b8" strokeWidth={0.7} />)}
        </g>
      </IsoBox>
      <IsoBox cx={cx} cy={cy} w={0.95} d={1.1} h={3} z={z + 12} mat={mat} radius={3} shadow={0}>
        {label && (
          <g transform={tf.transform}>
            <rect x={12} y={20} width={29} height={22} rx={3} fill="#fdfbf7" stroke={INK} strokeWidth={0.8} />
            <rect x={18} y={28} width={17} height={2.6} rx={1.3} fill="#d8d0c4" />
            <rect x={18} y={34} width={12} height={2.6} rx={1.3} fill="#d8d0c4" />
          </g>
        )}
      </IsoBox>
    </g>
  );
}

function Ledger({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "amber";
  return (
    <g>
      <Book z={0} mat={tone} shadow={0.07} />
      <Book cx={0.04} cy={-0.03} z={15} mat="green" label shadow={0} />
    </g>
  );
}

/* ------------------------------------------------------------ cabinet */

function Cabinet({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "slate";
  const fr = faceRight(0, 0, 0.9, 0.9, 0, 80);
  const W = 0.9 * 56;
  const dh = 21, gap = 4;
  const ys = [4, 4 + dh + gap, 4 + 2 * (dh + gap)];
  return (
    <IsoBox w={0.9} d={0.9} h={80} mat="slate" radius={5}>
      <g transform={fr.transform}>
        {ys.map((y, i) => (
          <g key={i}>
            <rect x={4} y={y} width={W - 8} height={dh} rx={3} fill="url(#g-slate-top)" stroke={INK} strokeWidth={1.1} />
            <rect x={17.2} y={y + 3} width={16} height={5} rx={1} fill="#fdfbf7" stroke={INK} strokeWidth={0.7} />
            <rect x={18.2} y={y + 12} width={14} height={3} rx={1.5} fill={INK} />
          </g>
        ))}
        <rect x={36} y={7} width={6} height={4} rx={2} fill={`url(#g-${tone}-side)`} stroke={INK} strokeWidth={0.7} />
      </g>
    </IsoBox>
  );
}

/* ------------------------------------------------------------ cloud */

const CLOUD = "M-24,18 A10,10 0 0 1 -26,-1 A11,11 0 0 1 -6,-10 A14,14 0 0 1 20,-4 A12,12 0 0 1 24,18 Z";

function Cloud({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "blue";
  const s = P(0, 0, 48);
  const floor = P(0, 0, 10);
  return (
    <g>
      <IsoBox w={1.2} d={1.2} h={10} mat="slab" radius={10} shadow={0.15} />
      <ellipse cx={floor.x} cy={floor.y} rx={36} ry={18} fill="#6b5236" opacity={0.15} filter="url(#blur-sm)" />
      <Float>
        <Extrude d={CLOUD} transform={`translate(${s.x} ${s.y})`} depth={{ x: -5, y: -3 }} mat={tone}>
          <g transform={`translate(${s.x} ${s.y})`}>
            <path d="M0,7 V-7 M-5,-2 L0,-7 L5,-2" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </Extrude>
      </Float>
    </g>
  );
}

/* ------------------------------------------------------------ key */

const KEY = "M26.65,17 L54,17 L54,23 L52,23 L52,30 L48,30 L48,23 L44,23 L44,30 L40,30 L40,23 L26.65,23 A13,13 0 1 1 26.65,17 Z";

function Key({ n }: { n: SceneNode }) {
  const mat: Material = n.tone ?? "gold";
  const f = faceRight(0, 0, 0.08, 1.0, 16, 40);
  return (
    <g>
      <IsoBox w={1.2} d={1.2} h={10} mat="slab" radius={10} shadow={0.15} />
      <Extrude d={KEY} transform={f.transform} mat={mat}>
        <g transform={f.transform}>
          <circle cx={14} cy={20} r={5} fill="#f0e7dc" stroke={INK} strokeWidth={1.2} />
        </g>
      </Extrude>
    </g>
  );
}

/* ------------------------------------------------------------ chip */

function Chip({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "violet";
  const pins: { cx: number; cy: number; w: number; d: number }[] = [];
  for (const k of [-0.3, -0.15, 0, 0.15, 0.3]) {
    pins.push({ cx: 0.44, cy: k, w: 0.05, d: 0.08 });
    pins.push({ cx: k, cy: 0.44, w: 0.08, d: 0.05 });
  }
  pins.sort((a, b) => a.cx + a.cy - (b.cx + b.cy));
  const top = P(0, 0, 19);
  return (
    <g>
      {pins.map((p, i) => (
        <FlatBox key={i} cx={p.cx} cy={p.cy} w={p.w} d={p.d} h={6} z={0} top="#e6e1db" left="#cfc8c0" right="#bdb5aa" outline={1.2} radius={1} />
      ))}
      <IsoBox w={0.85} d={0.85} h={12} z={4} mat="slate" radius={4} />
      <IsoBox w={0.5} d={0.5} h={3} z={16} mat={tone} radius={3} shadow={0}>
        <SceneIcon name="bolt" x={top.x} y={top.y - 7} size={14} color={INK} />
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ sign */

function Sign({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "teal";
  const f = faceRight(0, 0, 0.08, 0.95, 46, 38);
  return (
    <g>
      <IsoBox w={0.7} d={0.7} h={8} mat="slab" radius={6} shadow={0.15} />
      <IsoBox w={0.1} d={0.1} h={70} z={8} mat="metal" radius={2} />
      <IsoBox w={0.08} d={0.95} h={38} z={46} mat={tone} radius={5}>
        <g transform={f.transform}>
          <SceneIcon name={n.icon ?? "link"} x={f.width / 2} y={15} size={20} color={INK} />
          <line x1={13} x2={f.width - 13} y1={30} y2={30} stroke={INK} strokeWidth={1} opacity={0.5} />
          <line x1={20} x2={f.width - 20} y1={34.5} y2={34.5} stroke={INK} strokeWidth={1} opacity={0.5} />
        </g>
      </IsoBox>
    </g>
  );
}

/* ------------------------------------------------------------ server */

function Server({ n }: { n: SceneNode }) {
  const tone: Material = n.tone ?? "blue";
  const fr = faceRight(0, 0, 0.9, 0.9, 0, 88);
  const fl = faceLeft(0, 0, 0.9, 0.9, 0, 88);
  const W = 0.9 * 56;
  return (
    <g>
      <IsoBox w={0.9} d={0.9} h={88} mat="slate" radius={5}>
        <g transform={fr.transform}>
          {[0, 1, 2, 3, 4].map((i) => {
            const y = 6 + i * 16;
            return (
              <g key={i}>
                <rect x={4} y={y} width={W - 8} height={12} rx={2} fill="url(#g-slate-top)" stroke={INK} strokeWidth={1} />
                <circle cx={W - 14} cy={y + 6} r={1.6} fill="#7FC278" />
                <circle cx={W - 9} cy={y + 6} r={1.6} fill="#EFB041" />
                {[4, 6, 8].map((dy) => (
                  <line key={dy} x1={8} x2={24} y1={y + dy} y2={y + dy} stroke={INK} strokeWidth={0.8} opacity={0.25} />
                ))}
              </g>
            );
          })}
        </g>
        <g transform={fl.transform}>
          {Array.from({ length: 17 }, (_, i) => 8 + i * 5).map((y) => (
            <line key={y} x1={6} x2={fl.width - 6} y1={y} y2={y} stroke={INK} strokeWidth={1} opacity={0.15} />
          ))}
        </g>
      </IsoBox>
      <IsoBox w={0.9} d={0.9} h={5} z={88} mat={tone} radius={5} shadow={0} />
    </g>
  );
}

/* ------------------------------------------------------------ registry */

export const THING_MODELS: Partial<Record<ModelKind, (p: { n: SceneNode }) => React.JSX.Element>> = {
  shield: Shield,
  bank: Bank,
  vault: Vault,
  coins: Coins,
  ledger: Ledger,
  cabinet: Cabinet,
  cloud: Cloud,
  key: Key,
  chip: Chip,
  sign: Sign,
  server: Server,
};
