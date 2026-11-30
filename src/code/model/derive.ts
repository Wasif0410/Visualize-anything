import type { NodeStatus } from "../../types";
import type { AppModel, Finding, FindingType, FixStatus } from "./types";

/** A fix counts as in once its pull request is open (the map shows the after-state). */
export const isApplied = (s: FixStatus | undefined) => s === "pr_open" || s === "merged";

/** A finding is resolved once the fix that addresses it is in. */
export function isResolved(f: Finding, fixStatus: Readonly<Record<string, FixStatus>>): boolean {
  return Boolean(f.fixId && isApplied(fixStatus[f.fixId]));
}

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 } as const;

/** Findings of the given types, open first, then by severity, keeping the model's order otherwise. */
export function findingsOf(model: AppModel, types: readonly FindingType[], fixStatus: Readonly<Record<string, FixStatus>> = {}): Finding[] {
  return model.findings
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => types.includes(f.type))
    .sort((a, b) =>
      Number(isResolved(a.f, fixStatus)) - Number(isResolved(b.f, fixStatus)) ||
      SEVERITY_RANK[a.f.severity] - SEVERITY_RANK[b.f.severity] ||
      a.i - b.i)
    .map(({ f }) => f);
}

/**
 * Node colours for the Errors view: a node with an open error is critical, one with an
 * open warning is a warning, a node whose findings are all fixed is ok. Ghosts stay ghosts.
 */
export function errorStatus(model: AppModel, fixStatus: Readonly<Record<string, FixStatus>>): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {};
  for (const n of model.nodes) if (n.health === "missing") out[n.id] = "missing";
  for (const f of model.findings) {
    if (f.type === "improvement") continue;
    if (out[f.nodeId] === "missing") continue;
    if (isResolved(f, fixStatus)) { if (!out[f.nodeId]) out[f.nodeId] = "ok"; continue; }
    if (f.type === "error") out[f.nodeId] = "critical";
    else if (out[f.nodeId] !== "critical") out[f.nodeId] = "warning";
  }
  return out;
}

export interface Counts { errors: number; warnings: number; improvements: number }

/** Open findings per type, for the mode tabs. */
export function openCounts(model: AppModel, fixStatus: Readonly<Record<string, FixStatus>>): Counts {
  const open = model.findings.filter((f) => !isResolved(f, fixStatus));
  return {
    errors: open.filter((f) => f.type === "error").length,
    warnings: open.filter((f) => f.type === "warning").length,
    improvements: open.filter((f) => f.type === "improvement").length,
  };
}
