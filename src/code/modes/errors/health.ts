import type { Flow } from "../../../types";
import type { AppModel, Finding, FixStatus } from "../../model/types";
import { isResolved } from "../../model/derive";

/**
 * Pure helpers for the health check page: what the map shows (badges, traffic)
 * and how the summary reads. Kept out of the component so they stay easy to test.
 */

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2 errors · 1 warning", or "" when nothing is open. */
export function countsLine(errors: number, warnings: number): string {
  const parts: string[] = [];
  if (errors) parts.push(plural(errors, "error"));
  if (warnings) parts.push(plural(warnings, "warning"));
  return parts.join(" · ");
}

/**
 * One pill per node that has errors or warnings: "2 issues" while any are open,
 * "fixed" once they all are. Pills stay within the engine's 14-character limit.
 */
export function issueBadges(findings: readonly Finding[], fixStatus: Readonly<Record<string, FixStatus>>): Record<string, string> {
  const open = new Map<string, number>();
  const seen = new Set<string>();
  for (const f of findings) {
    seen.add(f.nodeId);
    if (!isResolved(f, fixStatus)) open.set(f.nodeId, (open.get(f.nodeId) ?? 0) + 1);
  }
  const out: Record<string, string> = {};
  for (const id of seen) {
    const n = open.get(id) ?? 0;
    out[id] = n ? plural(n, "issue") : "fixed";
  }
  return out;
}

/**
 * Gentle traffic on every live link: a request out, and a response back on links that are
 * part of a page load. A link that is called many times per request (an N+1 loop) carries
 * more dots, so the busy one stands out. Links to ghost parts carry nothing.
 */
export function ambientFlows(model: Pick<AppModel, "nodes" | "edges">): Flow[] {
  const missing = new Set(model.nodes.filter((n) => n.health === "missing").map((n) => n.id));
  return model.edges.flatMap((e): Flow[] => {
    if (missing.has(e.from) || missing.has(e.to)) return [];
    const out: Flow[] = [{ edge: e.id, kind: "request", count: e.callsPerRequest > 1 ? 3 : 1, speed: e.callsPerRequest > 1 ? 1.8 : 2.6 }];
    if (e.mainPath && e.callsPerRequest <= 1) out.push({ edge: e.id, dir: "back", kind: "response", count: 1, speed: 2.6 });
    return out;
  });
}
