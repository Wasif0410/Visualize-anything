import { useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { Flow, IconName, Lesson, NodeStatus, SceneNode, Tone } from "../types";
import { SceneIcon } from "../scene/icons";
import { modelFor, SIZE } from "../lib/modelKind";
import { P, r2, rounded, topPlane, type Pt } from "./iso";
import { Defs, INK, TONE } from "./prims";
import { Model } from "./models";
import { along, routeLesson } from "./route";
import { edgeArrows, layoutScene, PILL_H, zoneCorners, type Rect, type SceneState } from "./layout";
import { isPhone, panCamera, planCamera, planPhoneCamera, type CameraPlan } from "./camera";

/**
 * The lesson diagram, drawn in SVG the way the reference draws it.
 * Everything that is shown stays in view: the camera frames all visible
 * pieces, as large as fits (up to 1.6x, in 0.05 steps), and holds still
 * between steps while they still fit (src/svg/camera.ts). A step
 * "selects" by dimming everything it doesn't focus on.
 */

export type { SceneState } from "./layout";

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
  /** true = always show the whole diagram (the desktop behaviour). Phones otherwise zoom in on the step and pan. */
  fit?: boolean;
}

type Vis = "hidden" | "dim" | "on";


const DOT: Record<NonNullable<Flow["kind"]>, string> = { request: "request", response: "response", secure: "secure", event: "event" };

export function Scene({ lesson, state, fresh, playing, runKey, reducedMotion, onNodeClick, selected, fit = false }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const fade = useRef<SVGRadialGradientElement>(null);
  const routes = useMemo(() => routeLesson(lesson), [lesson]);
  const arrows = useMemo(() => edgeArrows(lesson), [lesson]);
  const dimming = state.focus.size > 0;
  const visOf = (id: string): Vis => (!state.visible.has(id) ? "hidden" : dimming && !state.focus.has(id) ? "dim" : "on");

  // Where everything goes (src/svg/layout.ts): the same pure code `npm run layout` checks.
  const { solids, zones, edges, labels, box, focusBox } = useMemo(
    () => layoutScene(lesson, state, fresh, routes, arrows),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lesson, routes, arrows, state.visible, state.badges, state.focus, state.flows, fresh],
  );
  const screenRoute = (id: string): Pt[] => routes.get(id)!.pts.map((p) => P(p.x, p.y));

  /* ---------------------------------------------- animation loop: camera glide + travelling dots */
  const live = useRef({ box, focusBox, fit, playing, reducedMotion, clock: 0, sceneId: lesson.id, zoom: 0, canPan: false, dragging: false });
  live.current.box = box;
  live.current.focusBox = focusBox;
  live.current.fit = fit;
  live.current.playing = playing;
  live.current.reducedMotion = reducedMotion;
  live.current.sceneId = lesson.id;
  useEffect(() => { live.current.clock = 0; }, [runKey]);
  // Phone pan (swipe), in scene units from the planned frame. Reset whenever the frame is re-planned.
  const pan = useRef({ dx: 0, dy: 0 });
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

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
    let planned: { box: Rect; focus: Rect; fit: boolean; cw: number; ch: number; sceneId: string; plan: CameraPlan } | null = null;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = live.current;
      const el = wrap.current, sv = svg.current;
      if (el && sv) {
        const cw = el.clientWidth, ch = el.clientHeight;
        if (cw > 0 && ch > 0) {
          const phoneZoom = isPhone(cw) && !L.fit;
          if (!planned || planned.box !== L.box || planned.focus !== L.focusBox || planned.fit !== L.fit || planned.cw !== cw || planned.ch !== ch || planned.sceneId !== L.sceneId) {
            // A new scene starts fresh; within one, the previous frame may be held (see camera.ts).
            const prev = planned && planned.sceneId === L.sceneId ? planned.plan : null;
            const plan = phoneZoom ? planPhoneCamera(L.box, L.focusBox, cw, ch, prev) : planCamera(L.box, cw, ch, prev);
            planned = { box: L.box, focus: L.focusBox, fit: L.fit, cw, ch, sceneId: L.sceneId, plan };
            pan.current = { dx: 0, dy: 0 };
          }
          let p = planned.plan;
          // A phone frame that shows less than the diagram can be panned by swiping (clamped inside it).
          const bw = L.box.x1 - L.box.x0, bh = L.box.y1 - L.box.y0;
          L.canPan = phoneZoom && (p.w < bw - 1e-6 || p.h < bh - 1e-6);
          if (L.canPan && (pan.current.dx !== 0 || pan.current.dy !== 0)) {
            const q = panCamera(p, L.box, pan.current.dx, pan.current.dy, cw);
            pan.current = { dx: q.x - p.x, dy: q.y - p.y };
            p = q;
          }
          L.zoom = p.zoom;
          const goal = { cx: p.x + p.w / 2, cy: p.y + p.h / 2, s: p.zoom };
          if (cam.s === 0 || L.reducedMotion || snap || L.dragging) Object.assign(cam, goal);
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

  // Swipe to pan a phone frame. A small move is still a tap (so node clicks work); past 4 px it drags.
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !live.current.canPan) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x, my = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(mx, my) < 4) return;
      d.moved = true;
      live.current.dragging = true;
      wrap.current?.setPointerCapture(e.pointerId);
    }
    d.x = e.clientX;
    d.y = e.clientY;
    const z = live.current.zoom || 1;
    pan.current = { dx: pan.current.dx - mx / z, dy: pan.current.dy - my / z };
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    live.current.dragging = false;
    if (d.moved) wrap.current?.releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      className="scene-wrap"
      ref={wrap}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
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


