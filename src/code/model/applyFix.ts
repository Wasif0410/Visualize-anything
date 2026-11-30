import type { AppModel, Fix } from "./types";

/**
 * Returns the model as it looks once `fix` is in: node/edge fields merged by id,
 * new nodes/edges appended (skipping ids that already exist). Never mutates its input.
 */
export function applyFixPatch(model: AppModel, fix: Fix): AppModel {
  const { nodes = [], edges = [], addNodes = [], addEdges = [] } = fix.after;
  const nodePatch = new Map(nodes.map((n) => [n.id, n]));
  const edgePatch = new Map(edges.map((e) => [e.id, e]));

  const nextNodes = model.nodes.map((n) => (nodePatch.has(n.id) ? { ...n, ...nodePatch.get(n.id) } : n));
  const nodeIds = new Set(nextNodes.map((n) => n.id));
  for (const n of addNodes) if (!nodeIds.has(n.id)) nextNodes.push(n);

  const nextEdges = model.edges.map((e) => (edgePatch.has(e.id) ? { ...e, ...edgePatch.get(e.id) } : e));
  const edgeIds = new Set(nextEdges.map((e) => e.id));
  for (const e of addEdges) if (!edgeIds.has(e.id)) nextEdges.push(e);

  return { ...model, nodes: nextNodes, edges: nextEdges };
}

/** Applies every fix whose id is in `applied`, in the model's fix order. */
export function withFixes(model: AppModel, applied: ReadonlySet<string>): AppModel {
  return model.fixes.filter((f) => applied.has(f.id)).reduce(applyFixPatch, model);
}
