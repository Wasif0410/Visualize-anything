import { useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent } from "react";
import type { Flow, IconName, Lesson, NodeStatus, SceneNode, Tone } from "../types";
import { SceneIcon } from "../scene/icons";
import { faceLabelled, footprint, modelFor, SIZE } from "../lib/modelKind";
import { ZONE_PAD } from "../lib/arrange";
import { P, r2, rounded, topPlane, type Pt } from "./iso";
import { Defs, INK, TONE } from "./prims";
import { Model } from "./models";
import { along, routeLesson } from "./route";
import { planCamera, type CameraPlan } from "./camera";

/**
 * The lesson diagram, drawn in SVG the way the reference draws it.
 * Everything that is shown stays in view: the camera frames all visible
 * pieces, as large as fits (up to 1.6x, in 0.05 steps), and holds still
 * between steps while they still fit (src/svg/camera.ts). A step
 * "selects" by dimming everything it doesn't focus on.
 */

export interface SceneState {
  visible: Set<string>;
  focus: Set<string>;
  flows: Flow[];
  badges: Record<string, string>;
  /** Node id → status. Absent = drawn normally. */
  status?: Record<string, NodeStatus>;
}

interface Props {
  lesson: Lesson;
  state: SceneState;
  fresh: Set<string>;
  playing: boolean;
  runKey: string;
  reducedMotion: boolean;
  /** Makes nodes clickable (and focusable). */
  onNodeClick?: (id: string) => void;
  /** Node to mark as selected (a ring, without dimming the rest). */
  selected?: string;
}

type Vis = "hidden" | "dim" | "on";
type Rect = { x0: number; y0: number; x1: number; y1: number };

const CH = 0.6; // JetBrains Mono advance width per unit of font size
const PILL_H = 22;

const DOT: Record<NonNullable<Flow["kind"]>, string> = { request: "request", response: "response", secure: "secure", event: "event" };

export function Scene({ lesson, state, fresh, playing, runKey, reducedMotion, onNodeClick, selected }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const fade = useRef<SVGRadialGradientElement>(null);
  const routes = useMemo(() => routeLesson(lesson), [lesson]);
  const byId = useMemo(() => new Map(lesson.nodes.map((n) => [n.id, n])), [lesson]);
  // Arrowheads show where things travel, matching the dots: forward dots → arrow at `to`, dots coming
  // back → arrow at `from`. A link with no dots points from `from` to `to`. `oneWay` forces one arrow.
  const arrows = useMemo(() => {
    const m = new Map<string, { start: boolean; end: boolean }>();
    for (const e of lesson.edges) {
      let fwd = false, back = false;
      for (const s of lesson.steps) for (const f of s.flows ?? []) if (f.edge === e.id) { if (f.dir === "back") back = true; else fwd = true; }
      if (e.oneWay || (!fwd && !back)) m.set(e.id, { start: false, end: true });
      else m.set(e.id, { start: back, end: fwd });
    }
    return m;
  }, [lesson]);
  const dimming = state.focus.size > 0;
  const visOf = (id: string): Vis => (!state.visible.has(id) ? "hidden" : dimming && !state.focus.has(id) ? "dim" : "on");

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
  const labels = useMemo(() => {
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
    const out: { key: string; id: string; x: number; y: number; w: number; text: string; sub?: string; icon?: IconName; kind: "node" | "edge" | "badge"; tone?: Tone }[] = [];
    // Name pills under each model (modules carry their name on the front face instead).
    for (const n of solids) {
      if (faceLabelled(modelFor(n))) continue;
      const s = SIZE[modelFor(n)], k = n.size ?? 1;
      const a = P(n.x + (s.w * k) / 2, n.y + (s.d * k) / 2);
      const w = pillWidth(n.label, 11.5, n.sublabel, 10, Boolean(n.icon));
      let best = { x: a.x, y: a.y + 9 }, bestScore = Infinity;
      for (const [dx, dy] of [[0, 9], [-w * 0.45, 4], [w * 0.45, 4], [0, 26], [-w * 0.75, 0], [w * 0.75, 0]]) {
        const r = { x0: a.x + dx - w / 2, x1: a.x + dx + w / 2, y0: a.y + dy, y1: a.y + dy + PILL_H };
        const onTip = tips.some((q) => Math.min(r.x1, q.x1) > Math.max(r.x0, q.x0) && Math.min(r.y1, q.y1) > Math.max(r.y0, q.y0));
        const score = hits(r) + (onTip ? 5000 : 0) + Math.abs(dx) * 0.35 + Math.abs(dy - 9) * 0.6;
        if (score < bestScore) { bestScore = score; best = { x: a.x + dx, y: a.y + dy }; }
      }
      taken.push({ x0: best.x - w / 2, x1: best.x + w / 2, y0: best.y, y1: best.y + PILL_H });
      out.push({ key: `n-${n.id}`, id: n.id, x: best.x, y: best.y, w, text: n.label, sub: n.sublabel, icon: n.icon, kind: "node" });
    }
    // Badges above the model they belong to (or above a link's middle).
    for (const [id, text] of Object.entries(state.badges)) {
      if (!state.visible.has(id)) continue;
      const n = byId.get(id);
      const w = pillWidth(text, 10.5);
      let x: number, y: number;
      if (n) { const r = modelRect(n); x = (r.x0 + r.x1) / 2; y = r.y0 - PILL_H - 8; }
      else if (routes.has(id)) { const m = along(screenRoute(id), 0.5); x = m.x; y = m.y - PILL_H - 12; }
      else continue;
      // Lift a badge clear of any arrowhead it would cover.
      for (let tries = 0; tries < 4 && tips.some((q) => Math.min(x + w / 2, q.x1) > Math.max(x - w / 2, q.x0) && Math.min(y + PILL_H, q.y1) > Math.max(y, q.y0)); tries++) y -= 14;
      taken.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + PILL_H });
      out.push({ key: `b-${id}-${text}`, id, x, y, w, text, kind: "badge", tone: n?.tone ?? "amber" });
    }
    // Link labels: only for links this step is about (new, highlighted, or carrying dots), so busy
    // diagrams stay calm. Each slides along its link to the first clear spot.
    const flowing = new Set(state.flows.map((f) => f.edge));
    for (const e of edges) {
      if (!e.label) continue;
      if (!fresh.has(e.id) && !state.focus.has(e.id) && !flowing.has(e.id)) continue;
      const pts = screenRoute(e.id);
      const w = pillWidth(e.label, 10.5);
      let best = along(pts, 0.5), bestScore = Infinity, bestHit = Infinity;
      for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78]) {
        // On the link, or sitting just beside it (above or below), whichever is clear.
        for (const side of [0, -1, 1]) {
          const m0 = along(pts, t);
          const m = { x: m0.x, y: m0.y + side * (PILL_H * 0.5 + 6) };
          const box = { x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - PILL_H / 2, y1: m.y + PILL_H / 2 };
        // Covering an arrowhead is never acceptable.
        const hit = hits(box) + (tips.some((q) => Math.min(box.x1, q.x1) > Math.max(box.x0, q.x0) && Math.min(box.y1, q.y1) > Math.max(box.y0, q.y0)) ? 1e6 : 0);
          const score = hit + Math.abs(t - 0.5) * 60 + Math.abs(side) * 14;
          if (score < bestScore) { bestScore = score; best = m; bestHit = hit; }
        }
      }
      // No clear spot: leave the label out rather than pile it on something (clean beats complete).
      if (bestHit > w * 4) continue;
      taken.push({ x0: best.x - w / 2, x1: best.x + w / 2, y0: best.y - PILL_H / 2, y1: best.y + PILL_H / 2 });
      out.push({ key: `e-${e.id}`, id: e.id, x: best.x, y: best.y - PILL_H / 2, w, text: e.label, kind: "edge" });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, state.visible, state.badges, state.focus, state.flows, fresh]);

  /* ---------------------------------------------- what the camera frames: everything visible */
  const box = useMemo<Rect>(() => {
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (r: Rect) => { b.x0 = Math.min(b.x0, r.x0); b.y0 = Math.min(b.y0, r.y0); b.x1 = Math.max(b.x1, r.x1); b.y1 = Math.max(b.y1, r.y1); };
    for (const n of solids) add(modelRect(n));
    for (const l of labels) add({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: l.y, y1: l.y + PILL_H + 2 });
    for (const e of edges) for (const p of screenRoute(e.id)) add({ x0: p.x, x1: p.x, y0: p.y, y1: p.y });
    for (const z of zones) for (const p of zoneCorners(z)) add({ x0: p.x, x1: p.x, y0: p.y, y1: p.y });
    if (!Number.isFinite(b.x0)) return { x0: -200, y0: -120, x1: 200, y1: 120 };
    return b;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson, state.visible, labels, zones.map((z) => `${z.x},${z.y},${z.w},${z.h}`).join("|")]);

  /* ---------------------------------------------- animation loop: camera glide + travelling dots */
  const live = useRef({ box, playing, reducedMotion, clock: 0, sceneId: lesson.id });
  live.current.box = box;
  live.current.playing = playing;
  live.current.reducedMotion = reducedMotion;
  live.current.sceneId = lesson.id;
  useEffect(() => { live.current.clock = 0; }, [runKey]);

  const dotPlan = state.flows.flatMap((f, i) => {
    if (!state.visible.has(f.edge) || !routes.has(f.edge)) return [];
    const count = Math.max(1, Math.min(4, f.count ?? 2));
    return Array.from({ length: count }, (_, k) => ({ key: `${runKey}-${i}-${k}`, i, k, count, f, pts: screenRoute(f.edge) }));
  });
  const dotEls = useRef(new Map<string, SVGCircleElement>());
  const plan = useRef(dotPlan);
  plan.current = dotPlan;

  useEffect(() => {
    let raf = 0, last = performance.now(), snap = false;
    const cam = { cx: 0, cy: 0, s: 0 };
    // The frame for the current content; re-planned only when the content, canvas or scene changes.
    let planned: { box: Rect; cw: number; ch: number; sceneId: string; plan: CameraPlan } | null = null;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = live.current;
      const el = wrap.current, sv = svg.current;
      if (el && sv) {
        const cw = el.clientWidth, ch = el.clientHeight;
        if (cw > 0 && ch > 0) {
          if (!planned || planned.box !== L.box || planned.cw !== cw || planned.ch !== ch || planned.sceneId !== L.sceneId) {
            // A new scene starts fresh; within one, the previous frame may be held (see camera.ts).
            const prev = planned && planned.sceneId === L.sceneId ? planned.plan : null;
            planned = { box: L.box, cw, ch, sceneId: L.sceneId, plan: planCamera(L.box, cw, ch, prev) };
          }
          const p = planned.plan;
          const goal = { cx: p.x + p.w / 2, cy: p.y + p.h / 2, s: p.zoom };
          if (cam.s === 0 || L.reducedMotion || snap) Object.assign(cam, goal);
          else {
            const k = 1 - Math.exp(-dt * 3.6);
            cam.cx += (goal.cx - cam.cx) * k;
            cam.cy += (goal.cy - cam.cy) * k;
            cam.s *= Math.pow(goal.s / cam.s, k); // glide the zoom in log space so it feels even
          }
          const vw = cw / cam.s, vh = ch / cam.s;
          sv.setAttribute("viewBox", `${r2(cam.cx - vw / 2)} ${r2(cam.cy - vh / 2)} ${r2(vw)} ${r2(vh)}`);
          const g = fade.current;
          if (g) { g.setAttribute("cx", String(r2(cam.cx))); g.setAttribute("cy", String(r2(cam.cy + 20))); g.setAttribute("r", String(r2(Math.max(vw, vh) * 0.62))); }
        }
      }
      if (L.playing && !L.reducedMotion) L.clock += dt;
      for (const d of plan.current) {
        const c = dotEls.current.get(d.key);
        if (!c) continue;
        const dur = d.f.speed ?? 2.2;
        const t0 = L.clock - 0.55 - (dur / d.count) * d.k - d.i * 0.3;
        let u = L.reducedMotion ? 0.4 : t0 < 0 ? -1 : (t0 % dur) / dur;
        if (u < 0) { c.setAttribute("opacity", "0"); continue; }
        u = u * u * (3 - 2 * u);
        if (d.f.dir === "back") u = 1 - u;
        const p = along(d.pts, u);
        const edge = Math.min(u, 1 - u);
        c.setAttribute("cx", String(r2(p.x)));
        c.setAttribute("cy", String(r2(p.y)));
        c.setAttribute("r", String(r2(5.6 * Math.min(1, edge * 9 + 0.3))));
        c.setAttribute("opacity", "1");
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    // Dev aid: jump the camera to its goal now (browsers pause animation frames in hidden tabs).
    const w = window as unknown as { __sceneSnap?: () => void };
    if (import.meta.env.DEV) w.__sceneSnap = () => { snap = true; loop(performance.now()); snap = false; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
    return () => cancelAnimationFrame(raf);
  }, []);

  const freshKey = (id: string) => (fresh.has(id) ? `${id}@${runKey}` : id);

  return (
    <div className="scene-wrap" ref={wrap}>
      <svg ref={svg} className="scene-svg" role={onNodeClick ? "group" : "img"} aria-label={`Diagram: ${lesson.title}`} preserveAspectRatio="xMidYMid meet">
        <Defs />
        <defs>
          <radialGradient id="grid-fade" ref={fade} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="600">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="grid-mask" maskUnits="userSpaceOnUse" x="-6000" y="-6000" width="12000" height="12000">
            <rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#grid-fade)" />
          </mask>
        </defs>

        <Grid />

        {zones.map((z) => <Zone key={z.id} n={z} vis={visOf(z.id)} />)}

        {solids.map((n) => {
          const st = state.status?.[n.id];
          return st && st !== "missing" ? <StatusPlate key={`s-${n.id}`} n={n} status={st} vis={visOf(n.id)} /> : null;
        })}

        {dimming && solids.filter((n) => state.focus.has(n.id)).map((n) => <Halo key={`h-${n.id}`} n={n} />)}
        {selected && !dimming && solids.filter((n) => n.id === selected).map((n) => <Halo key={`sel-${n.id}`} n={n} />)}

        {edges.map((e) => (
          <g key={freshKey(e.id)} className={`slink${fresh.has(e.id) ? " slink--new" : ""}`} data-state={visOf(e.id)} data-edge={e.id}>
            <Link pts={screenRoute(e.id)} style={e.style} start={arrows.get(e.id)?.start} end={arrows.get(e.id)?.end ?? true} />
          </g>
        ))}

        {dotPlan.map((d) => (
          <circle
            key={d.key}
            ref={(c) => { if (c) dotEls.current.set(d.key, c); else dotEls.current.delete(d.key); }}
            className={`sdot sdot--${DOT[d.f.kind ?? "request"]}`}
            r={5.6}
            opacity={0}
          />
        ))}

        {solids.map((n) => {
          const o = P(n.x, n.y);
          return (
            <g
              key={freshKey(n.id)}
              className={`snode${fresh.has(n.id) ? " snode--new" : ""}${onNodeClick ? " snode--clickable" : ""}`}
              data-state={visOf(n.id)}
              data-status={state.status?.[n.id]}
              data-node={n.id}
              {...(onNodeClick && visOf(n.id) !== "hidden" ? {
                role: "button",
                tabIndex: 0,
                "aria-label": `${n.label}${state.status?.[n.id] ? ` (${STATUS_LABEL[state.status[n.id]]})` : ""}`,
                onClick: () => onNodeClick(n.id),
                onKeyDown: (e: KeyboardEvent<SVGGElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNodeClick(n.id); } },
              } : {})}
            >
              <g className="snode__drop">
                <g transform={`translate(${r2(o.x)} ${r2(o.y)})${n.size && n.size !== 1 ? ` scale(${n.size})` : ""}`}>
                  <ScaledModel n={n} />
                </g>
              </g>
            </g>
          );
        })}

        {labels.map((l) => (
          <g key={fresh.has(l.id) ? `${l.key}@${runKey}` : l.key} className={`slabel slabel--${l.kind}${fresh.has(l.id) ? " slabel--new" : ""}`} data-state={visOf(l.id)}>
            <Pill x={l.x} y={l.y} w={l.w} text={l.text} sub={l.sub} icon={l.icon} kind={l.kind} tone={l.tone} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------ pieces */

/**
 * A model drawn at its node's size. Scaling would thicken or thin every
 * outline, so outlines are set back to their drawn width: a big model keeps
 * the same crisp 1.9 px ink line as everything else.
 */
function ScaledModel({ n }: { n: SceneNode }) {
  const k = n.size ?? 1;
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.querySelectorAll<SVGElement>("[stroke-width]").forEach((el) => {
      const base = el.dataset.sw ?? el.getAttribute("stroke-width") ?? "1";
      el.dataset.sw = base;
      el.setAttribute("stroke-width", String(r2(Number(base) / k)));
    });
  });
  return <g ref={ref}><Model n={n} /></g>;
}

/** The floor grid: thin lines along both floor axes, fading out toward the edges of the view. */
function Grid() {
  const N = 48;
  const lines: string[] = [];
  for (let k = -N; k <= N; k++) {
    const a = P(k + 0.5, -N), b = P(k + 0.5, N), c = P(-N, k + 0.5), d = P(N, k + 0.5);
    lines.push(`M${r2(a.x)},${r2(a.y)}L${r2(b.x)},${r2(b.y)}`, `M${r2(c.x)},${r2(c.y)}L${r2(d.x)},${r2(d.y)}`);
  }
  return <path className="sgrid" d={lines.join("")} mask="url(#grid-mask)" />;
}

function zoneCorners(n: SceneNode): Pt[] {
  const w = n.w ?? 4, h = n.h ?? 4;
  const x0 = n.x - w / 2, x1 = n.x + w / 2, y0 = n.y - h / 2, y1 = n.y + h / 2;
  return [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
}

/** A floor area that groups nodes: a soft tinted plate with a dashed edge and its name painted on the floor. */
function Zone({ n, vis }: { n: SceneNode; vis: Vis }) {
  const tone = TONE[n.tone ?? "blue"];
  const w = n.w ?? 4, h = n.h ?? 4;
  const d = rounded(zoneCorners(n), 16);
  const at = P(n.x - w / 2 + 0.32, n.y + h / 2 - 0.3);
  return (
    <g className="szone" data-state={vis}>
      <path d={d} fill={tone.top[1]} className="szone__fill" />
      <path d={d} fill="none" stroke={tone.ink} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="7 5" strokeLinejoin="round" />
      <g transform={topPlane(at)}>
        <text className="szone__label" x={0} y={0} fill={tone.ink}>{n.label.toUpperCase()}</text>
      </g>
    </g>
  );
}

const STATUS_LABEL: Record<NodeStatus, string> = { ok: "healthy", warning: "warning", critical: "critical", missing: "missing" };
const STATUS_COLOR: Record<Exclude<NodeStatus, "missing">, { fill: string; ring: string }> = {
  ok: { fill: "#e3f3dc", ring: "#3fa456" },
  warning: { fill: "#fdebc8", ring: "#d9892b" },
  critical: { fill: "#fbd9dd", ring: "#d04e6a" },
};

/** A coloured plate under a node showing its health: green ok, amber warning, red (pulsing) critical. */
function StatusPlate({ n, status, vis }: { n: SceneNode; status: Exclude<NodeStatus, "missing">; vis: Vis }) {
  const s = SIZE[modelFor(n)], k = n.size ?? 1;
  const hw = (s.w * k) / 2 + 0.42, hd = (s.d * k) / 2 + 0.42;
  const d = rounded([P(n.x - hw, n.y - hd), P(n.x + hw, n.y - hd), P(n.x + hw, n.y + hd), P(n.x - hw, n.y + hd)], 16);
  const c = STATUS_COLOR[status];
  return (
    <g className={`sstatus sstatus--${status}`} data-state={vis}>
      <path d={d} fill={c.fill} opacity={0.95} />
      <path d={d} fill="none" stroke={c.ring} strokeWidth={2.2} strokeLinejoin="round" className="sstatus__ring" />
    </g>
  );
}

/** A soft highlighted plate under a node the step is about. */
function Halo({ n }: { n: SceneNode }) {
  const s = SIZE[modelFor(n)], k = n.size ?? 1;
  const hw = (s.w * k) / 2 + 0.32, hd = (s.d * k) / 2 + 0.32;
  const d = rounded([P(n.x - hw, n.y - hd), P(n.x + hw, n.y - hd), P(n.x + hw, n.y + hd), P(n.x - hw, n.y + hd)], 14);
  return (
    <g className="shalo">
      <path d={d} fill="#fff4d9" opacity={0.95} />
      <path d={d} fill="none" stroke="#d99a3d" strokeWidth={1.6} strokeDasharray="6 5" strokeLinejoin="round" className="shalo__ring" />
    </g>
  );
}

/** A link on the floor: ink line with round caps, arrowheads at both ends, rounded corners. */
function Link({ pts, style, start, end }: { pts: Pt[]; style?: "dashed" | "solid" | "dotted"; start?: boolean; end?: boolean }) {
  const d = rounded(pts, 12, false);
  const m = style === "dotted" ? "url(#arrow-muted)" : "url(#arrow)";
  const cls = style === "dotted" ? " slink__path--muted" : style === "dashed" ? " slink__path--dashed" : "";
  return <path d={d} className={`slink__path${cls}`} markerStart={start ? m : undefined} markerEnd={end ? m : undefined} />;
}

/** The reference's pill: cream body, ink outline, a hard ink shadow 2px below. */
function Pill({ x, y, w, text, sub, icon, kind, tone }: { x: number; y: number; w: number; text: string; sub?: string; icon?: IconName; kind: "node" | "edge" | "badge"; tone?: Tone }) {
  const x0 = x - w / 2;
  const fill = kind === "badge" ? TONE[tone ?? "amber"].top[1] : "#fbf6ef";
  const size = kind === "node" ? 11.5 : 10.5;
  let tx = x0 + 9;
  return (
    <g>
      <rect x={r2(x0)} y={r2(y + 2)} width={r2(w)} height={PILL_H} rx={PILL_H / 2} fill="#1c1a17" />
      <rect x={r2(x0)} y={r2(y)} width={r2(w)} height={PILL_H} rx={PILL_H / 2} fill={fill} stroke={INK} strokeWidth={1.3} />
      {icon && (() => { const el = <SceneIcon name={icon} x={tx + 6} y={y + PILL_H / 2} size={12} color={INK} />; tx += 16; return el; })()}
      <text x={r2(tx)} y={r2(y + PILL_H / 2 + size * 0.36)} fontSize={size} fontWeight={kind === "node" ? 800 : 700} fill={INK}>
        {text}
        {sub && <tspan dx={7} fontSize={10} fontWeight={600} fill="#6f6961">{sub}</tspan>}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------ geometry helpers */

function pillWidth(text: string, size: number, sub?: string, subSize = 10, icon = false) {
  return 18 + (icon ? 16 : 0) + text.length * size * CH + (sub ? 7 + sub.length * subSize * CH : 0);
}

/** Screen rectangle a model covers (footprint plus height). */
function modelRect(n: SceneNode): Rect {
  const s = SIZE[modelFor(n)], k = n.size ?? 1;
  const hw = (s.w * k) / 2, hd = (s.d * k) / 2;
  return {
    x0: P(n.x - hw, n.y + hd).x, x1: P(n.x + hw, n.y - hd).x,
    y0: P(n.x - hw, n.y - hd).y - s.h * k, y1: P(n.x + hw, n.y + hd).y + 4,
  };
}
