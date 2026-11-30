import type { AppEdge, AppModel, AppNode } from "../../model/types";
import type { NodeSim, SimResult } from "../../model/simulate";
import { formatMs, formatUsers } from "../../model/simulate";
import { USERS_MAX, USERS_MIN, clampUsers } from "../../store";
import type { Flow, NodeStatus } from "../../../types";

/**
 * Pure helpers for the load lab: the logarithmic users slider, how the simulation
 * turns into dots, badges and colours on the map, and the plain-English reading
 * of the current numbers. No React here, so the numbers are easy to reason about.
 */

/** The slider runs 0..SLIDER_STEPS; users grow exponentially along it (10 → 100,000). */
export const SLIDER_STEPS = 1000;
const SPAN = Math.log(USERS_MAX / USERS_MIN);

/** Quick picks under the slider. */
export const PRESETS = [10, 1_000, 10_000, 100_000] as const;

/** Rounds to `digits` significant figures, so the slider lands on readable counts (12k, not 12,331). */
function roundSig(n: number, digits: number): number {
  if (n <= 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(n)) - digits + 1);
  return Math.round(n / p) * p;
}

export function usersToSlider(users: number): number {
  return Math.round((Math.log(clampUsers(users) / USERS_MIN) / SPAN) * SLIDER_STEPS);
}

export function sliderToUsers(value: number): number {
  const v = Math.min(SLIDER_STEPS, Math.max(0, value));
  return clampUsers(roundSig(USERS_MIN * Math.exp((v / SLIDER_STEPS) * SPAN), 2));
}

/** Calls per second at which an edge shows its busiest animation. */
const CPS_FULL = 100_000;
const SPEED_IDLE = 2.6;
const SPEED_BUSY = 1.2;

/**
 * Dots on one edge: more of them, moving faster, as calls per second go up
 * (log scale: 1 call/s is calm, 100,000 calls/s is a flood). Speed is rounded
 * to 0.1 s so small slider moves don't make the dots stutter.
 */
export function flowFor(edgeId: string, callsPerSec: number): Flow | undefined {
  if (!(callsPerSec > 0)) return undefined;
  const t = Math.min(1, Math.max(0, Math.log10(callsPerSec) / Math.log10(CPS_FULL)));
  const count = Math.min(4, Math.max(1, 1 + Math.round(t * 3)));
  const speed = Math.round((SPEED_IDLE - (SPEED_IDLE - SPEED_BUSY) * t) * 10) / 10;
  return { edge: edgeId, kind: "request", count, speed };
}

export function sceneFlows(model: Pick<AppModel, "edges">, sim: SimResult, shown: ReadonlySet<string>): Flow[] {
  return model.edges.flatMap((e) => {
    const f = shown.has(e.id) ? flowFor(e.id, sim.edges[e.id]?.callsPerSec ?? 0) : undefined;
    return f ? [f] : [];
  });
}

/** Node colours straight from the simulation (ghost boxes stay ghosts). */
export function sceneStatus(sim: SimResult): Record<string, NodeStatus> {
  return Object.fromEntries(Object.entries(sim.nodes).map(([id, n]) => [id, n.health]));
}

/** Compact counts in the same style as the user count: 50k, 1.2k, 400. */
export const compact = formatUsers;

/** Exact counts with thousands separators: 50,000. */
export function exact(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** Latency on every main-path edge, plus the load on the bottleneck. */
export function sceneBadges(model: Pick<AppModel, "edges">, sim: SimResult, shown: ReadonlySet<string>): Record<string, string> {
  const badges: Record<string, string> = {};
  for (const e of model.edges) {
    const s = sim.edges[e.id];
    if (e.mainPath && s && shown.has(e.id)) badges[e.id] = formatMs(s.latencyMs);
  }
  const b = sim.bottleneck;
  if (b && shown.has(b)) badges[b] = `${compact(sim.nodes[b].load)} calls/s`;
  return badges;
}

export type LoadState = "healthy" | "busy" | "overloaded";

export interface LoadStory {
  state: LoadState;
  /** The bottleneck, or the busiest part when everything is healthy. */
  node?: AppNode;
  nodeSim?: NodeSim;
  /** The edge sending the most calls per page view into `node`. */
  hotEdge?: AppEdge;
}

/** What the numbers say right now, for the explanation panel. Derived, never hard-coded. */
export function describeLoad(model: Pick<AppModel, "nodes" | "edges">, sim: SimResult): LoadStory {
  let id = sim.bottleneck;
  if (!id) {
    let worst = -1;
    for (const n of model.nodes) {
      const s = sim.nodes[n.id];
      if (s && n.health !== "missing" && n.capacityRps > 0 && s.util > worst) { worst = s.util; id = n.id; }
    }
  }
  const node = model.nodes.find((n) => n.id === id);
  const nodeSim = id ? sim.nodes[id] : undefined;
  const hotEdge = model.edges
    .filter((e) => e.to === id)
    .reduce<AppEdge | undefined>((best, e) => (!best || e.callsPerRequest > best.callsPerRequest ? e : best), undefined);
  const health = sim.bottleneck ? nodeSim?.health : "ok";
  const state: LoadState = health === "critical" ? "overloaded" : health === "warning" ? "busy" : "healthy";
  return { state, node, nodeSim, hotEdge };
}

/** "20×", "1.4×". */
export function formatSlowdown(x: number): string {
  return `${x >= 10 ? Math.round(x) : x.toFixed(1)}×`;
}

export function percent(util: number): string {
  return `${Math.round(util * 100)}%`;
}
