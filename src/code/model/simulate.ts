import type { AppModel, Health } from "./types";

/**
 * Load simulation: one documented formula.
 * Pure, so the map, the panel and the load lab all get the same numbers.
 *
 *   rps         = users × ACTIVE_SHARE
 *   load(node)  = rps × (calls into that node per request, summed over incoming edges)
 *   util(node)  = min(load / capacityRps, MAX_UTIL)
 *   slowdown    = 1 / (1 − util)                      simple queueing curve
 *   edgeLatency = latencyMs × callsPerRequest × slowdown(target)
 *   p50         = sum of edgeLatency over edges with mainPath
 *   health      = util < 0.6 → ok · < 0.85 → warning · else critical
 *
 * It is an estimate, and the UI says so.
 */

export const ACTIVE_SHARE = 0.1;
export const MAX_UTIL = 0.95;
export const WARN_AT = 0.6;
export const CRITICAL_AT = 0.85;

export interface NodeSim {
  /** Requests per second arriving at this node. */
  load: number;
  /** 0..MAX_UTIL. Nodes with no capacity (CI, staging…) are 0. */
  util: number;
  /** load ÷ capacity, uncapped: how far past its limit a node is (ranks the bottleneck). */
  pressure: number;
  slowdown: number;
  health: Health;
}

export interface EdgeSim {
  latencyMs: number;
  /** Calls per second travelling along this edge. */
  callsPerSec: number;
}

export interface SimResult {
  users: number;
  rps: number;
  nodes: Record<string, NodeSim>;
  edges: Record<string, EdgeSim>;
  p50Ms: number;
  /** The node furthest past its capacity, if any node is past the warning level. */
  bottleneck?: string;
}

export function healthFor(util: number): Exclude<Health, "missing"> {
  if (util < WARN_AT) return "ok";
  if (util < CRITICAL_AT) return "warning";
  return "critical";
}

export function simulate(model: Pick<AppModel, "nodes" | "edges">, users: number): SimResult {
  const safeUsers = Number.isFinite(users) && users > 0 ? users : 0;
  const rps = safeUsers * ACTIVE_SHARE;

  const load: Record<string, number> = {};
  for (const e of model.edges) load[e.to] = (load[e.to] ?? 0) + rps * e.callsPerRequest;

  const nodes: Record<string, NodeSim> = {};
  for (const n of model.nodes) {
    if (n.health === "missing") {
      nodes[n.id] = { load: 0, util: 0, pressure: 0, slowdown: 1, health: "missing" };
      continue;
    }
    const l = load[n.id] ?? 0;
    const pressure = n.capacityRps > 0 ? l / n.capacityRps : 0;
    const util = Math.min(pressure, MAX_UTIL);
    nodes[n.id] = { load: l, util, pressure, slowdown: 1 / (1 - util), health: healthFor(util) };
  }

  const edges: Record<string, EdgeSim> = {};
  let p50Ms = 0;
  for (const e of model.edges) {
    const slowdown = nodes[e.to]?.slowdown ?? 1;
    const latencyMs = e.latencyMs * e.callsPerRequest * slowdown;
    edges[e.id] = { latencyMs, callsPerSec: rps * e.callsPerRequest };
    if (e.mainPath) p50Ms += latencyMs;
  }

  // Ranked on uncapped pressure: several nodes can hit the util cap at once, but only one is furthest past it.
  let bottleneck: string | undefined;
  let worst = 0;
  for (const [id, s] of Object.entries(nodes)) {
    if (s.util >= WARN_AT && s.pressure > worst) { worst = s.pressure; bottleneck = id; }
  }

  return { users: safeUsers, rps, nodes, edges, p50Ms, bottleneck };
}

/** "90 ms", "4.1 s". */
export function formatMs(ms: number): string {
  if (!Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`;
}

/** "10", "1.2k", "100k". */
export function formatUsers(users: number): string {
  if (users < 1000) return String(Math.round(users));
  const k = users / 1000;
  return `${k < 10 && !Number.isInteger(k) ? k.toFixed(1) : Math.round(k)}k`;
}
