import type { NodeStatus } from "../../types";
import type { AppModel, Finding, FindingType } from "./types";

const SEVERITY_RANK = { high: 0, medium: 1, low: 2 } as const;

/** Findings of the given types, worst first, keeping the model's order otherwise. */
export function findingsOf(model: AppModel, types: readonly FindingType[]): Finding[] {
  return model.findings
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => types.includes(f.type))
    .sort((a, b) => SEVERITY_RANK[a.f.severity] - SEVERITY_RANK[b.f.severity] || a.i - b.i)
    .map(({ f }) => f);
}

/**
 * Node colours for the Errors view: a node with an error is critical, one with only
 * warnings is a warning. Ghosts (missing pieces) stay ghosts.
 */
export function errorStatus(model: AppModel): Record<string, NodeStatus> {
  const out: Record<string, NodeStatus> = {};
  for (const n of model.nodes) if (n.health === "missing") out[n.id] = "missing";
  for (const f of model.findings) {
    if (f.type === "improvement" || out[f.nodeId] === "missing") continue;
    if (f.type === "error") out[f.nodeId] = "critical";
    else if (out[f.nodeId] !== "critical") out[f.nodeId] = "warning";
  }
  return out;
}

export interface Counts { errors: number; warnings: number; improvements: number }

/** Findings per type, for the mode tabs and summaries. */
export function countFindings(model: AppModel): Counts {
  return {
    errors: model.findings.filter((f) => f.type === "error").length,
    warnings: model.findings.filter((f) => f.type === "warning").length,
    improvements: model.findings.filter((f) => f.type === "improvement").length,
  };
}
