import type { Lesson, NodeStatus } from "../types";
import type { SceneState } from "../svg/Scene";

export interface StepView extends SceneState {
  metrics: Record<string, string>;
  /** Metric keys whose value changed at this step (to flash them). */
  freshMetrics: Set<string>;
  ticks: Set<number>;
}

/** Folds steps 0..index into what the scene and panels should show. */
export function viewAt(lesson: Lesson, index: number): StepView {
  const visible = new Set<string>();
  const metrics: Record<string, string> = {};
  const ticks = new Set<number>();
  const status: Record<string, NodeStatus> = {};
  for (const n of lesson.nodes) if (n.status) status[n.id] = n.status;
  let freshMetrics = new Set<string>();
  const last = Math.max(0, Math.min(index, lesson.steps.length - 1));
  for (let i = 0; i <= last; i++) {
    const s = lesson.steps[i];
    s.add?.forEach((id) => visible.add(id));
    s.remove?.forEach((id) => visible.delete(id));
    s.ticks?.forEach((t) => ticks.add(t));
    if (s.status) Object.assign(status, s.status);
    if (s.metrics) {
      if (i === last) freshMetrics = new Set(Object.keys(s.metrics));
      Object.assign(metrics, s.metrics);
    }
  }
  const step = lesson.steps[last];
  // An edge is only shown when both its ends are shown.
  for (const e of lesson.edges) {
    if (visible.has(e.id) && (!visible.has(e.from) || !visible.has(e.to))) visible.delete(e.id);
  }
  return {
    visible,
    focus: new Set(step?.focus ?? []),
    flows: step?.flows ?? [],
    badges: step?.badges ?? {},
    status,
    metrics,
    freshMetrics,
    ticks,
  };
}

/** Developer check: every id a step mentions must exist. Logged once in dev. */
export function validateLesson(lesson: Lesson): string[] {
  const ids = new Set([...lesson.nodes.map((n) => n.id), ...lesson.edges.map((e) => e.id)]);
  const problems: string[] = [];
  const nodeIds = new Set(lesson.nodes.map((n) => n.id));
  for (const e of lesson.edges) {
    if (!nodeIds.has(e.from)) problems.push(`${lesson.id}: edge ${e.id} from unknown node ${e.from}`);
    if (!nodeIds.has(e.to)) problems.push(`${lesson.id}: edge ${e.id} to unknown node ${e.to}`);
  }
  lesson.steps.forEach((s, i) => {
    for (const id of Object.keys(s.status ?? {})) if (!nodeIds.has(id)) problems.push(`${lesson.id} step ${i + 1}: status for unknown node "${id}"`);
    const mention = [...(s.add ?? []), ...(s.remove ?? []), ...(s.focus ?? []), ...Object.keys(s.badges ?? {}), ...(s.flows ?? []).map((f) => f.edge)];
    for (const id of mention) if (!ids.has(id)) problems.push(`${lesson.id} step ${i + 1}: unknown id "${id}"`);
    for (const t of s.ticks ?? []) if (t < 0 || t >= lesson.learn.length) problems.push(`${lesson.id} step ${i + 1}: tick ${t} out of range`);
    for (const k of Object.keys(s.metrics ?? {})) if (!lesson.metrics?.some((m) => m.key === k)) problems.push(`${lesson.id} step ${i + 1}: unknown metric "${k}"`);
  });
  const dup = lesson.nodes.map((n) => n.id).concat(lesson.edges.map((e) => e.id)).filter((id, i, a) => a.indexOf(id) !== i);
  for (const d of new Set(dup)) problems.push(`${lesson.id}: duplicate id "${d}"`);
  return problems;
}
