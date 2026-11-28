import type { SceneNode, Tone } from "../../types";
import { SceneIcon } from "../../scene/icons";
import { P, r2, rightPlane, rounded, topPlane } from "../iso";
import { Cylinder, FlatBox, INK, IsoBox, SoftShadow, TONE, type Material } from "../prims";

/**
 * TEMPLATE MODELS. Every other model copies these: draw around floor (0, 0),
 * build bodies with IsoBox / FlatBox / Cylinder (the reference's layered
 * technique), lay flat detail onto faces with topPlane / leftPlane /
 * rightPlane, outline in INK, keep to the shared palette (TONE).
 */

const toneOf = (n: SceneNode): Tone => n.tone ?? "blue";

/* ------------------------------------------------------------ person */

/** A small standing person (customer, owner, developer...). `hood` for attackers. */
export function Person({ x, y, z, tone, hood = false }: { x: number; y: number; z: number; tone: Tone; hood?: boolean }) {
  const s = P(x, y, z);
  const t = TONE[tone];
  const shirt = `url(#g-${tone}-side)`;
  const skin = "#f3cfae";
  return (
    <g>
      <ellipse cx={s.x} cy={s.y + 1} rx={13} ry={5.5} fill="#6b5236" opacity={0.2} filter="url(#blur-sm)" />
      {/* legs */}
      <rect x={s.x - 7.5} y={s.y - 19} width={6.5} height={19} rx={3.2} fill="#4a4f60" stroke={INK} strokeWidth={1.4} />
      <rect x={s.x + 1} y={s.y - 19} width={6.5} height={19} rx={3.2} fill="#565b6d" stroke={INK} strokeWidth={1.4} />
      {/* arms behind the body */}
      <rect x={s.x - 15} y={s.y - 41} width={7} height={21} rx={3.5} fill={t.side[1]} stroke={INK} strokeWidth={1.4} transform={`rotate(8 ${s.x - 11} ${s.y - 40})`} />
      <rect x={s.x + 8} y={s.y - 41} width={7} height={21} rx={3.5} fill={t.side[1]} stroke={INK} strokeWidth={1.4} transform={`rotate(-8 ${s.x + 11} ${s.y - 40})`} />
      {/* body */}
      <path d={`M${s.x - 11},${s.y - 16} L${s.x - 11},${s.y - 34} Q${s.x - 11},${s.y - 44} ${s.x},${s.y - 44} Q${s.x + 11},${s.y - 44} ${s.x + 11},${s.y - 34} L${s.x + 11},${s.y - 16} Q${s.x + 11},${s.y - 13} ${s.x + 8},${s.y - 13} L${s.x - 8},${s.y - 13} Q${s.x - 11},${s.y - 13} ${s.x - 11},${s.y - 16} Z`} fill={shirt} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${s.x - 7},${s.y - 40} Q${s.x},${s.y - 37} ${s.x + 7},${s.y - 40}`} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1.4} strokeLinecap="round" />
      {/* head */}
      {hood ? (
        <g>
          <path d={`M${s.x - 12},${s.y - 46} Q${s.x - 13},${s.y - 66} ${s.x},${s.y - 67} Q${s.x + 13},${s.y - 66} ${s.x + 12},${s.y - 46} Z`} fill={shirt} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <ellipse cx={s.x} cy={s.y - 53} rx={7} ry={7.5} fill="#3a3440" />
          <circle cx={s.x - 2.6} cy={s.y - 54} r={1.2} fill="#fbe1df" />
          <circle cx={s.x + 2.6} cy={s.y - 54} r={1.2} fill="#fbe1df" />
        </g>
      ) : (
        <g>
          <circle cx={s.x} cy={s.y - 54} r={9.5} fill={skin} stroke={INK} strokeWidth={1.6} />
          <path d={`M${s.x - 9.4},${s.y - 55} Q${s.x - 10},${s.y - 66} ${s.x},${s.y - 66} Q${s.x + 10},${s.y - 66} ${s.x + 9.4},${s.y - 56} Q${s.x + 4},${s.y - 61} ${s.x - 3},${s.y - 59} Q${s.x - 7},${s.y - 58} ${s.x - 9.4},${s.y - 55} Z`} fill="#4a3426" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
          <circle cx={s.x - 3.2} cy={s.y - 53} r={1.15} fill={INK} />
          <circle cx={s.x + 3.2} cy={s.y - 53} r={1.15} fill={INK} />
          <path d={`M${s.x - 2.5},${s.y - 49.5} Q${s.x},${s.y - 48} ${s.x + 2.5},${s.y - 49.5}`} fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------ laptop */

/** A laptop: base with keys and trackpad, an upright screen on its back-left edge showing a web page. */
export function Laptop({ cx, cy, z, tone }: { cx: number; cy: number; z: number; tone: Tone }) {
  const w = 0.72, d = 1.05, baseH = 5;
  const x0 = cx - w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
  const zb = z + baseH;
  const H = 46; // screen height px
  const W = d * 56; // screen width px along the face
  // Keys laid flat on the base (topPlane: u runs away from the screen along floor x, v along the laptop's width).
  const keys: { u: number; v: number }[] = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 10; col++) keys.push({ u: 4 + row * 5.6, v: 5.2 + col * 4.9 });
  const s0 = P(x0, y1, zb), s1 = P(x0, y0, zb);
  const back = { x: s1.x, y: s1.y - H }, top = { x: s0.x, y: s0.y - H };
  return (
    <g>
      <SoftShadow points={[P(x0, y0, z), P(cx + w / 2, y0, z), P(cx + w / 2, y1, z), P(x0, y1, z)]} opacity={0.16} />
      <FlatBox cx={cx} cy={cy} w={w} d={d} h={baseH} z={z} top="#efeae4" left="#ddd6ce" right="#cfc8c0" />
      <g transform={topPlane(P(x0, y0, zb))} fill="#fbf8f4" stroke="#b9b1a7" strokeWidth={0.55}>
        {keys.map((k, i) => <rect key={i} x={k.u} y={k.v} width={4.6} height={4.3} rx={0.8} />)}
      </g>
      <g transform={topPlane(P(x0, y0, zb))}>
        <rect x={28} y={19} width={9} height={21} rx={1.6} fill="#f6f2ec" stroke="#b9b1a7" strokeWidth={0.6} />
      </g>
      {/* screen: back edge strip, then the front panel */}
      <path d={rounded([s0, s1, back, top], 3)} transform="translate(-4 -2)" fill="#6E6862" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <path d={rounded([s0, s1, back, top], 3)} fill="#3D3935" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <g transform={rightPlane(top)}>
        <rect x={3.2} y={3.2} width={W - 6.4} height={H - 7} rx={1.8} fill="#f7f3ee" />
        <rect x={3.2} y={3.2} width={W - 6.4} height={6.5} rx={1.8} fill="#ebe5dc" />
        <circle cx={7} cy={6.4} r={1.1} fill="#E5534B" />
        <circle cx={10.3} cy={6.4} r={1.1} fill="#EFB041" />
        <circle cx={13.6} cy={6.4} r={1.1} fill="#7FC278" />
        <rect x={7} y={13} width={W - 14} height={13} rx={2} fill={`url(#g-${tone === "rose" ? "rose" : "violet"}-side)`} />
        <rect x={7} y={29} width={W - 20} height={2.6} rx={1.3} fill="#d8d0c4" />
        <rect x={7} y={33.6} width={W - 28} height={2.6} rx={1.3} fill="#d8d0c4" />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ TEMPLATE 1: desk */

/** A person at their laptop on a cream slab. Used for every human in a lesson. */
export function Desk({ n }: { n: SceneNode }) {
  const tone = toneOf(n);
  const hood = n.icon === "flag" || tone === "rose";
  return (
    <g>
      <IsoBox w={1.5} d={1.5} h={16} mat="slab" radius={12} shadow={0.15} />
      <Laptop cx={0.2} cy={-0.12} z={16} tone={hood ? "rose" : tone} />
      <Person x={-0.42} y={0.5} z={16} tone={tone} hood={hood} />
    </g>
  );
}

/* ------------------------------------------------------------ TEMPLATE 2: block */

/** An app module: the reference's rounded block, icon on top, name on the front. */
export function Block({ n, mat }: { n: SceneNode; mat?: Material }) {
  const m: Material = mat ?? toneOf(n);
  const h = 46;
  const top = P(0, 0, h);
  const front = P(0.5, 0.5, h);
  return (
    <IsoBox w={1} d={1} h={h} mat={m}>
      {n.icon && <SceneIcon name={n.icon} x={top.x} y={top.y - 1} size={22} color={INK} />}
      <text x={front.x} y={r2(front.y + 14.5)} textAnchor="middle" fontSize={13.5} fontWeight={800} fill={INK} fontFamily="var(--font-mono)">{n.label}</text>
      {n.sublabel && <text x={front.x} y={r2(front.y + 27.5)} textAnchor="middle" fontSize={10} fontWeight={600} fill={INK} opacity={0.85} fontFamily="var(--font-mono)">{n.sublabel}</text>}
    </IsoBox>
  );
}

/* ------------------------------------------------------------ TEMPLATE 3: database */

/** A database: the reference's cylinder standing on a small green tile, database icon on its body. */
export function Database({ n }: { n: SceneNode }) {
  const mat: Material = n.tone === "violet" || !n.tone ? "store" : toneOf(n);
  const tileH = 6;
  const c = P(0, 0, tileH);
  return (
    <g>
      <IsoBox w={1.25} d={1.25} h={tileH} mat="green" radius={7} shadow={0.06} rim={false} />
      <Cylinder r={34} h={40} z={tileH} mat={mat} shadow={0} />
      <path d={`M${r2(c.x - 34)},${r2(c.y - 19)} A34,17 0 0 0 ${r2(c.x + 34)},${r2(c.y - 19)}`} fill="none" stroke={INK} strokeOpacity={0.3} strokeWidth={1.3} />
      <SceneIcon name={n.icon === "clock" ? "clock" : "database"} x={c.x} y={c.y - 3} size={16} color={INK} />
    </g>
  );
}

/* ------------------------------------------------------------ stand-in */

/** Temporary stand-in for kinds that don't have their own model yet: a block with the icon. */
export function StandIn({ n }: { n: SceneNode }) {
  const top = P(0, 0, 40);
  return (
    <IsoBox w={1} d={1} h={40} mat={toneOf(n)}>
      {n.icon && <SceneIcon name={n.icon} x={top.x} y={top.y - 1} size={22} color={INK} />}
    </IsoBox>
  );
}

/* ------------------------------------------------------------ the app itself */

/**
 * The main app: the same rounded block as a module, but bigger, because it
 * holds the most. Icon on top, name and a short note on the front.
 */
export function AppBox({ n }: { n: SceneNode }) {
  const m: Material = n.tone ?? "blue";
  const w = 1.6, h = 62;
  const top = P(0, 0, h);
  const front = P(w / 2, w / 2, h);
  return (
    <IsoBox w={w} d={w} h={h} mat={m} radius={12}>
      <SceneIcon name={n.icon ?? "server"} x={top.x} y={top.y - 1} size={30} color={INK} />
      <text x={front.x} y={r2(front.y + 20)} textAnchor="middle" fontSize={17} fontWeight={800} fill={INK}>{n.label}</text>
      {n.sublabel && <text x={front.x} y={r2(front.y + 35)} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={INK} opacity={0.85}>{n.sublabel}</text>}
    </IsoBox>
  );
}
